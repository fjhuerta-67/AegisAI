/**
 * Robust CSV/TSV Parser for Delta Prioritization Workshop
 * Handles:
 * - Comma (,), semicolon (;), and tab (\t) delimiters
 * - Escaped quotes and embedded delimiters within fields
 * - Case-insensitive Spanish and English header mapping
 * - Automatic number parsing and percentage normalization
 * - Fallback to positional columns if headers are missing
 */

import * as XLSX from 'xlsx';

export interface RawDeltaProjectInput {
  id: string;
  name: string;
  description: string;
  businessUnit: string;
  dataTypes: string[];
  deploymentTarget?: string;
  businessImpact: number;
  technicalFeasibility: number;
  regulatoryComplexity: number;
  regulatoryViability: number;
}

export interface CsvParseResult {
  success: boolean;
  projects: RawDeltaProjectInput[];
  detectedDelimiter: string;
  rowCount: number;
  headers: string[];
  warnings: string[];
  error?: string;
}

export interface ExcelParseResult extends CsvParseResult {
  availableSheets: string[];
  selectedSheet: string;
}

// Header synonym map
const HEADER_ALIASES = {
  id: ['id', 'id_proyecto', 'id_project', 'código', 'codigo', 'clave', 'code', 'proj_id', 'idproyecto', 'identificador'],
  name: ['nombre', 'name', 'nombre_proyecto', 'project_name', 'proyecto', 'project', 'iniciativa', 'initiative', 'título', 'titulo', 'title', 'sistema', 'system'],
  businessUnit: ['unidad', 'unidad_negocio', 'unidad_de_negocio', 'business_unit', 'bu', 'área', 'area', 'departamento', 'department', 'dirección', 'direccion'],
  description: ['descripcion', 'descripción', 'description', 'detalle', 'details', 'alcance', 'scope', 'diagnostico', 'diagnostico_aegis', 'resumen', 'summary'],
  businessImpact: ['impacto', 'impacto_negocio', 'impacto_negocio_x', 'business_impact', 'impact', 'valor', 'valor_negocio', 'negocio', 'x'],
  technicalFeasibility: ['factibilidad', 'factibilidad_tecnica', 'factibilidad_tecnica_y', 'technical_feasibility', 'feasibility', 'viabilidad_tecnica', 'tecnica', 'y'],
  regulatoryComplexity: ['complejidad', 'complejidad_normativa', 'regulatory_complexity', 'compliance_complexity', 'riesgo', 'esfuerzo_normativo', 'normativa'],
  regulatoryViability: ['viabilidad', 'viabilidad_normativa', 'viabilidad_normativa_z', 'regulatory_viability', 'viabilidad_legal', 'z'],
  dataTypes: ['datos', 'tipos_datos', 'tipo_datos', 'data_types', 'datatypes', 'datos_procesados', 'informacion', 'marcos_aplicables'],
  deploymentTarget: ['despliegue', 'deployment_target', 'target', 'infraestructura', 'tecnologia', 'stack', 'plataforma', 'cloud']
};

/**
 * Split text into records respecting double quotes
 */
function splitLinesRespectingQuotes(text: string): string[] {
  const lines: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    const next = text[i + 1];

    if (char === '"') {
      current += '"';
      if (inQuotes && next === '"') {
        current += '"';
        i++; // skip escaped quote
      } else {
        inQuotes = !inQuotes;
      }
    } else if ((char === '\n' || (char === '\r' && next === '\n')) && !inQuotes) {
      if (char === '\r') i++; // skip \r
      if (current.trim().length > 0) {
        lines.push(current);
      }
      current = '';
    } else if (char !== '\r') {
      current += char;
    }
  }

  if (current.trim().length > 0) {
    lines.push(current);
  }

  return lines;
}

/**
 * Split a single line into column tokens based on detected delimiter
 */
function tokenizeLine(line: string, delimiter: string): string[] {
  const tokens: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    const next = line[i + 1];

    if (char === '"') {
      if (inQuotes && next === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (char === delimiter && !inQuotes) {
      tokens.push(current.trim());
      current = '';
    } else {
      current += char;
    }
  }

  tokens.push(current.trim());
  return tokens;
}

/**
 * Detect most probable delimiter by testing comma, semicolon, tab, pipe
 */
function detectDelimiter(sampleLines: string[]): string {
  const candidates = [',', ';', '\t', '|'];
  let bestDelimiter = ',';
  let bestScore = -1;

  for (const delimiter of candidates) {
    const counts = sampleLines.map(line => {
      let count = 0;
      let inQuotes = false;
      for (let i = 0; i < line.length; i++) {
        if (line[i] === '"') inQuotes = !inQuotes;
        else if (line[i] === delimiter && !inQuotes) count++;
      }
      return count;
    });

    const minCount = Math.min(...counts);
    const maxCount = Math.max(...counts);
    const avgCount = counts.reduce((a, b) => a + b, 0) / counts.length;

    if (avgCount > 0 && maxCount - minCount <= 1) {
      const score = avgCount * 10 - (maxCount - minCount);
      if (score > bestScore) {
        bestScore = score;
        bestDelimiter = delimiter;
      }
    }
  }

  return bestDelimiter;
}

/**
 * Clean and parse a numeric field (0 to 100)
 */
function parseScore(val: any, fallback: number = 50): number {
  if (val === null || val === undefined) return fallback;
  if (typeof val === 'number') return Math.min(100, Math.max(0, val));

  let str = String(val).trim();
  if (!str) return fallback;

  // Remove quotes, %, pts, and spaces
  str = str.replace(/[%"'\s$]/g, '');

  // Handle European/Spanish comma decimals (e.g. "85,5" -> "85.5")
  if (str.includes(',') && !str.includes('.')) {
    str = str.replace(',', '.');
  }

  const parsed = parseFloat(str);
  if (isNaN(parsed)) return fallback;
  return Math.min(100, Math.max(0, Math.round(parsed * 10) / 10));
}

/**
 * Clean dataTypes array
 */
function parseDataTypes(val: any): string[] {
  if (Array.isArray(val)) return val.map(s => String(s).trim()).filter(Boolean);
  if (!val) return ['Datos Internos'];
  const str = String(val).replace(/^[\[\]"']+|[\[\]"']+$/g, '');
  const parts = str.split(/[;,|/]/).map(s => s.trim()).filter(Boolean);
  return parts.length > 0 ? parts : ['Datos Internos'];
}

/**
 * Main CSV Parser for Delta Projects
 */
export function parseDeltaCsv(rawContent: string): CsvParseResult {
  const warnings: string[] = [];
  const clean = rawContent.replace(/^\uFEFF/, '').trim(); // Remove BOM if present

  if (!clean) {
    return {
      success: false,
      projects: [],
      detectedDelimiter: ',',
      rowCount: 0,
      headers: [],
      warnings: [],
      error: 'El contenido está vacío.'
    };
  }

  const lines = splitLinesRespectingQuotes(clean);
  if (lines.length < 1) {
    return {
      success: false,
      projects: [],
      detectedDelimiter: ',',
      rowCount: 0,
      headers: [],
      warnings: [],
      error: 'No se encontraron líneas válidas en el archivo.'
    };
  }

  // Detect delimiter using the first 3 lines
  const sample = lines.slice(0, Math.min(lines.length, 3));
  const delimiter = detectDelimiter(sample);

  // Check if first line is a header
  const firstRowTokens = tokenizeLine(lines[0], delimiter);
  const normalizedTokens = firstRowTokens.map(t =>
    t.toLowerCase().replace(/[^a-z0-9_áéíóúñ]/g, '')
  );

  // Match columns to known fields
  const colMap: Partial<Record<keyof typeof HEADER_ALIASES, number>> = {};
  let headerMatchCount = 0;

  normalizedTokens.forEach((token, idx) => {
    for (const [field, aliases] of Object.entries(HEADER_ALIASES)) {
      if (aliases.includes(token) && colMap[field as keyof typeof HEADER_ALIASES] === undefined) {
        colMap[field as keyof typeof HEADER_ALIASES] = idx;
        headerMatchCount++;
        break;
      }
    }
  });

  const hasHeader = headerMatchCount >= 2;
  const dataLines = hasHeader ? lines.slice(1) : lines;

  if (dataLines.length === 0) {
    return {
      success: false,
      projects: [],
      detectedDelimiter: delimiter,
      rowCount: 0,
      headers: firstRowTokens,
      warnings,
      error: 'El archivo sólo contiene encabezados pero ninguna fila de datos.'
    };
  }

  const projects: RawDeltaProjectInput[] = [];

  dataLines.forEach((line, lineIdx) => {
    const tokens = tokenizeLine(line, delimiter);
    if (tokens.every(t => t.length === 0)) return; // Skip empty rows

    let id = '';
    let name = '';
    let businessUnit = 'General';
    let description = '';
    let businessImpact = 50;
    let technicalFeasibility = 50;
    let regulatoryComplexity = 35;
    let regulatoryViability = 65;
    let dataTypes: string[] = ['Datos Internos'];
    let deploymentTarget = 'Cloud Run';

    if (hasHeader) {
      if (colMap.id !== undefined && tokens[colMap.id]) {
        id = tokens[colMap.id];
      }
      if (colMap.name !== undefined && tokens[colMap.name]) {
        name = tokens[colMap.name];
      }
      if (colMap.businessUnit !== undefined && tokens[colMap.businessUnit]) {
        businessUnit = tokens[colMap.businessUnit];
      }
      if (colMap.description !== undefined && tokens[colMap.description]) {
        description = tokens[colMap.description];
      }
      if (colMap.businessImpact !== undefined && tokens[colMap.businessImpact]) {
        businessImpact = parseScore(tokens[colMap.businessImpact], 50);
      }
      if (colMap.technicalFeasibility !== undefined && tokens[colMap.technicalFeasibility]) {
        technicalFeasibility = parseScore(tokens[colMap.technicalFeasibility], 50);
      }
      if (colMap.regulatoryComplexity !== undefined && tokens[colMap.regulatoryComplexity]) {
        regulatoryComplexity = parseScore(tokens[colMap.regulatoryComplexity], 35);
        regulatoryViability = 100 - regulatoryComplexity;
      } else if (colMap.regulatoryViability !== undefined && tokens[colMap.regulatoryViability]) {
        regulatoryViability = parseScore(tokens[colMap.regulatoryViability], 65);
        regulatoryComplexity = 100 - regulatoryViability;
      }
      if (colMap.dataTypes !== undefined && tokens[colMap.dataTypes]) {
        dataTypes = parseDataTypes(tokens[colMap.dataTypes]);
      }
      if (colMap.deploymentTarget !== undefined && tokens[colMap.deploymentTarget]) {
        deploymentTarget = tokens[colMap.deploymentTarget];
      }
    } else {
      // Positional fallback
      id = tokens[0] || `PRJ-${lineIdx + 1}`;
      name = tokens[1] || `Iniciativa ${lineIdx + 1}`;
      businessUnit = tokens[2] || 'Operaciones';
      description = tokens[3] || '';
      businessImpact = parseScore(tokens[4], 50);
      technicalFeasibility = parseScore(tokens[5], 50);
      regulatoryComplexity = parseScore(tokens[6], 35);
      regulatoryViability = 100 - regulatoryComplexity;
      if (tokens[7]) {
        dataTypes = parseDataTypes(tokens[7]);
      }
    }

    // Fallbacks if ID or Name are empty
    if (!id) id = `PRJ-${lineIdx + 1}`;
    if (!name) name = `Proyecto ${lineIdx + 1}`;

    projects.push({
      id,
      name,
      description,
      businessUnit,
      dataTypes,
      deploymentTarget,
      businessImpact,
      technicalFeasibility,
      regulatoryComplexity,
      regulatoryViability,
    });
  });

  if (projects.length === 0) {
    return {
      success: false,
      projects: [],
      detectedDelimiter: delimiter,
      rowCount: 0,
      headers: hasHeader ? firstRowTokens : [],
      warnings,
      error: 'No se pudieron extraer proyectos válidos de las filas analizadas.'
    };
  }

  return {
    success: true,
    projects,
    detectedDelimiter: delimiter,
    rowCount: projects.length,
    headers: hasHeader ? firstRowTokens : [],
    warnings
  };
}

export interface ExcelParseOptions {
  sheetName?: string;
}

/**
 * Universal parser for Excel workbooks (.xlsx, .xls)
 * Automatically detects sheets, picks the most relevant worksheet with project rows,
 * and converts to delta projects via parseDeltaCsv.
 */
export function parseDeltaExcel(buffer: ArrayBuffer | Uint8Array, options?: ExcelParseOptions): ExcelParseResult {
  try {
    const workbook = XLSX.read(buffer, { type: 'array' });
    const sheetNames = workbook.SheetNames || [];
    if (sheetNames.length === 0) {
      return {
        success: false,
        projects: [],
        detectedDelimiter: ',',
        rowCount: 0,
        headers: [],
        warnings: ['El archivo Excel no contiene hojas de cálculo visibles.'],
        error: 'El archivo Excel no contiene hojas de cálculo visibles.',
        availableSheets: [],
        selectedSheet: ''
      };
    }

    let targetSheetName = options?.sheetName;
    if (!targetSheetName || !sheetNames.includes(targetSheetName)) {
      const priorityKeywords = ['iniciativa', 'proyecto', 'project', 'delta', 'taller', 'priorizac', 'casos', 'use cases', 'initiatives'];
      const matchingSheet = sheetNames.find(s => priorityKeywords.some(k => s.toLowerCase().includes(k)));
      if (matchingSheet) {
        targetSheetName = matchingSheet;
      } else {
        // Find sheet with largest range / non-empty cell count
        let maxRows = -1;
        let bestSheet = sheetNames[0];
        for (const name of sheetNames) {
          const sheet = workbook.Sheets[name];
          if (sheet && sheet['!ref']) {
            const range = XLSX.utils.decode_range(sheet['!ref']);
            const rowCount = range.e.r - range.s.r + 1;
            if (rowCount > maxRows) {
              maxRows = rowCount;
              bestSheet = name;
            }
          }
        }
        targetSheetName = bestSheet;
      }
    }

    const worksheet = workbook.Sheets[targetSheetName];
    if (!worksheet) {
      return {
        success: false,
        projects: [],
        detectedDelimiter: ',',
        rowCount: 0,
        headers: [],
        warnings: [`No se encontró la hoja "${targetSheetName}".`],
        error: `La hoja "${targetSheetName}" no existe o no tiene contenido.`,
        availableSheets: sheetNames,
        selectedSheet: targetSheetName
      };
    }

    const csvContent = XLSX.utils.sheet_to_csv(worksheet, { blankrows: false });
    const csvResult = parseDeltaCsv(csvContent);

    return {
      ...csvResult,
      availableSheets: sheetNames,
      selectedSheet: targetSheetName
    };
  } catch (err: any) {
    return {
      success: false,
      projects: [],
      detectedDelimiter: ',',
      rowCount: 0,
      headers: [],
      warnings: [`Error al procesar el archivo Excel: ${err?.message || err}`],
      error: `Error al procesar el archivo Excel: ${err?.message || 'Formato no soportado'}`,
      availableSheets: [],
      selectedSheet: ''
    };
  }
}

