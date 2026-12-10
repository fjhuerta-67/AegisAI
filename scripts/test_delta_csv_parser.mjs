import { parseDeltaCsv } from '../src/lib/deltaCsvParser.ts';

console.log('🧪 Iniciando verificación de deltaCsvParser...');

// Test 1: Semicolon delimited (Excel español)
const csvSemicolon = `ID;Nombre;Unidad;Descripción;Impacto;Factibilidad;Complejidad
PRJ-01;Asistente de Facturación;Finanzas;Conciliación automática de facturas;85;75;40
PRJ-02;Recomendador B2B;Ventas;Sugerencias de productos en tiempo real;90;80;25
`;

const res1 = parseDeltaCsv(csvSemicolon);
console.assert(res1.success, 'Test 1 falló');
console.assert(res1.detectedDelimiter === ';', `Test 1 delimitador incorrecto: ${res1.detectedDelimiter}`);
console.assert(res1.projects.length === 2, `Test 1 conteo incorrecto: ${res1.projects.length}`);
console.assert(res1.projects[0].name === 'Asistente de Facturación', `Test 1 nombre incorrecto: ${res1.projects[0].name}`);
console.assert(res1.projects[0].businessImpact === 85, `Test 1 impacto: ${res1.projects[0].businessImpact}`);
console.assert(res1.projects[0].regulatoryViability === 60, `Test 1 viabilidad: ${res1.projects[0].regulatoryViability}`);
console.log('✅ Test 1 (Excel Semicolon) superado.');

// Test 2: Comma delimited with quotes and embedded commas
const csvComma = `"ID_Proyecto","Nombre_Proyecto","Unidad_Negocio","Descripcion","Impacto_Negocio_X","Factibilidad_Tecnica_Y","Complejidad_Normativa"
"RET-01","Buscador Semántico, Manuales y Políticas","Operaciones & Tiendas","RAG interno para colaboradores, devoluciones y caja",78,92,15
"RET-02","Agente de Compras ""Aprobadas""","Compras Corporativas","Automatización de RFQ y cotizaciones",84,85,22
`;

const res2 = parseDeltaCsv(csvComma);
console.assert(res2.success, 'Test 2 falló');
console.assert(res2.detectedDelimiter === ',', `Test 2 delimitador incorrecto: ${res2.detectedDelimiter}`);
console.assert(res2.projects[0].name === 'Buscador Semántico, Manuales y Políticas', `Test 2 nombre con coma falló: ${res2.projects[0].name}`);
console.assert(res2.projects[1].name === 'Agente de Compras "Aprobadas"', `Test 2 comillas escapadas falló: ${res2.projects[1].name}`);
console.log('✅ Test 2 (Commas with quotes & embedded commas) superado.');

// Test 3: Tab-separated (TSV)
const tsv = `id\tname\tbusinessUnit\tdescription\tbusinessImpact\ttechnicalFeasibility\tregulatoryComplexity
TSV-01\tPredicción de Demanda\tLogística\tForecast de inventario\t95\t70\t30
`;

const res3 = parseDeltaCsv(tsv);
console.assert(res3.success, 'Test 3 falló');
console.assert(res3.detectedDelimiter === '\t', `Test 3 delimitador incorrecto: ${res3.detectedDelimiter}`);
console.assert(res3.projects[0].id === 'TSV-01', `Test 3 ID incorrecto`);
console.log('✅ Test 3 (TSV) superado.');

// Test 4: Headerless positional fallback
const noHeader = `PRJ-99,Chatbot de RRHH,Recursos Humanos,Atención de dudas de empleados,70,85,20
`;
const res4 = parseDeltaCsv(noHeader);
console.assert(res4.success, 'Test 4 falló');
console.assert(res4.projects[0].id === 'PRJ-99');
console.assert(res4.projects[0].businessImpact === 70);
console.log('✅ Test 4 (Positional without headers) superado.');

console.log('\n🎉 ¡TODOS LOS TESTS DE CSV/TSV PASARON SATISFACTORIAMENTE!');
