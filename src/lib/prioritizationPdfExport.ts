import { DeltaPrioritizationResult, DeltaProject } from '../types';

export async function exportPrioritizationPDF(
  result: DeltaPrioritizationResult,
  clientName: string = 'Enterprise AI Client'
): Promise<void> {
  const { default: jsPDF } = await import('jspdf');
  const autoTableModule = await import('jspdf-autotable');
  const autoTable = (autoTableModule as any).default || autoTableModule;

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();

  // 1. Header Banner
  doc.setFillColor(15, 23, 42); // #0f172a
  doc.rect(0, 0, pageWidth, 36, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  doc.text('AEGIS AI • MATRIZ 3D DE PRIORIZACIÓN INICIAL POST-DELTA', 14, 15);

  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(148, 163, 184); // slate-400
  doc.text(
    `Re-priorización Basada en Complejidad Normativa, Ciberseguridad y Esfuerzo de Cumplimiento`,
    14,
    22
  );
  doc.text(
    `Generado por AegisAI Assurance Platform • Fecha: ${new Date().toLocaleDateString('es-MX', { year: 'numeric', month: 'long', day: 'numeric' })}`,
    14,
    29
  );

  // 2. Metadata Card
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(14, 42, pageWidth - 28, 40, 2, 2, 'FD');

  doc.setTextColor(15, 23, 42);
  doc.setFontSize(9);

  // Left column
  doc.setFont('helvetica', 'bold');
  doc.text('Perspectiva Analítica:', 18, 49);
  doc.setFont('helvetica', 'normal');
  doc.text(`${result.perspectiveConfig.name}`, 58, 49);

  doc.setFont('helvetica', 'bold');
  doc.text('Estrictez Regulatoria:', 18, 56);
  doc.setFont('helvetica', 'normal');
  doc.text(`${result.perspectiveConfig.regulatoryStrictness}`, 58, 56);

  doc.setFont('helvetica', 'bold');
  doc.text('Marcos Evaluados:', 18, 63);
  doc.setFont('helvetica', 'normal');
  doc.text(`${result.perspectiveConfig.primaryFrameworks.join(' • ')}`, 58, 63);

  // Right column (Sensitivity Weights & Waves)
  const colRightX = 120;
  doc.setFont('helvetica', 'bold');
  doc.text('Calibración de Pesos 3D:', colRightX, 49);
  doc.setFont('helvetica', 'normal');
  doc.text(
    `Negocio: ${result.weights.businessImpact}% | Técnica: ${result.weights.technicalFeasibility}% | Normativa: ${result.weights.regulatoryViability}%`,
    colRightX,
    55
  );

  doc.setFont('helvetica', 'bold');
  doc.text('Distribución por Olas:', colRightX, 63);
  doc.setFont('helvetica', 'normal');
  doc.text(
    `Ola 1: ${result.summary.wave1Count} | Ola 2: ${result.summary.wave2Count} | Ola 3: ${result.summary.wave3Count} (Total: ${result.summary.totalProjects})`,
    colRightX,
    69
  );

  doc.setFont('helvetica', 'bold');
  doc.text('Enfoque Estratégico:', 18, 72);
  doc.setFont('helvetica', 'normal');
  doc.text(`${result.perspectiveConfig.focusAreas.slice(0, 3).join(' • ')}`, 58, 72);

  // 3. Section Title: Comparative Table
  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(15, 23, 42);
  doc.text('1. Matriz Comparativa de Priorización (Delta Original vs AegisAI)', 14, 90);

  // 4. Comparative Table (Delta vs Aegis)
  const tableRows = result.projects.map((p) => {
    let shiftText = '= 0';
    if (p.rankShift > 0) shiftText = `+${p.rankShift} (Sube)`;
    else if (p.rankShift < 0) shiftText = `${p.rankShift} (Baja)`;

    const waveShort = p.implementationWave.includes('Ola 1')
      ? 'Ola 1: Fast-Track'
      : p.implementationWave.includes('Ola 2')
      ? 'Ola 2: Hardening'
      : 'Ola 3: Sandbox';

    return [
      `#${p.aegisFinalRank}`,
      shiftText,
      `#${p.deltaOriginalRank}`,
      `${p.id} - ${p.name}\n[${p.businessUnit}]`,
      `${p.businessImpact}%`,
      `${p.technicalFeasibility}%`,
      `${p.regulatoryViability}%`,
      `${p.aegisFinalScore}`,
      p.riskTier,
      waveShort,
    ];
  });

  autoTable(doc, {
    startY: 94,
    head: [
      [
        'Rank Aegis',
        'Cambio',
        'Rank Delta',
        'Proyecto & Unidad',
        'X: Neg.',
        'Y: Téc.',
        'Z: Norm.',
        'Score',
        'Riesgo',
        'Ola Asignada',
      ],
    ],
    body: tableRows,
    theme: 'grid',
    headStyles: {
      fillColor: [30, 41, 59],
      textColor: [255, 255, 255],
      fontSize: 8,
      fontStyle: 'bold',
      halign: 'center',
    },
    styles: {
      fontSize: 7.5,
      cellPadding: 2,
      valign: 'middle',
    },
    columnStyles: {
      0: { halign: 'center', fontStyle: 'bold', cellWidth: 16 },
      1: { halign: 'center', cellWidth: 18 },
      2: { halign: 'center', cellWidth: 16 },
      3: { cellWidth: 50 },
      4: { halign: 'center', cellWidth: 13 },
      5: { halign: 'center', cellWidth: 13 },
      6: { halign: 'center', cellWidth: 13 },
      7: { halign: 'center', fontStyle: 'bold', cellWidth: 13 },
      8: { halign: 'center', cellWidth: 14 },
      9: { halign: 'center', cellWidth: 20 },
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252],
    },
    didParseCell: (data: any) => {
      // Color-code wave column
      if (data.section === 'body' && data.column.index === 9) {
        const text = String(data.cell.raw);
        if (text.includes('Ola 1')) {
          data.cell.styles.textColor = [16, 185, 129];
          data.cell.styles.fontStyle = 'bold';
        } else if (text.includes('Ola 2')) {
          data.cell.styles.textColor = [217, 119, 6];
          data.cell.styles.fontStyle = 'bold';
        } else {
          data.cell.styles.textColor = [220, 38, 38];
          data.cell.styles.fontStyle = 'bold';
        }
      }
      // Color-code shift column
      if (data.section === 'body' && data.column.index === 1) {
        const text = String(data.cell.raw);
        if (text.includes('+')) {
          data.cell.styles.textColor = [16, 185, 129];
          data.cell.styles.fontStyle = 'bold';
        } else if (text.includes('-')) {
          data.cell.styles.textColor = [220, 38, 38];
          data.cell.styles.fontStyle = 'bold';
        }
      }
    },
  });

  // 5. Next Page: Prescriptive Guardrails & Puntos a Cuidar
  doc.addPage();

  // Header Banner Page 2
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, pageWidth, 20, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.text('2. PUNTOS SÚPER PRECISOS A CUIDAR Y GUARDRAILS TÉCNICOS', 14, 13);

  let currentY = 28;

  result.projects.forEach((proj, idx) => {
    // Check if we need a new page
    if (currentY > 240) {
      doc.addPage();
      currentY = 20;
    }

    doc.setFillColor(241, 245, 249);
    doc.setDrawColor(203, 213, 225);
    doc.roundedRect(14, currentY, pageWidth - 28, 8, 1, 1, 'FD');

    doc.setTextColor(15, 23, 42);
    doc.setFontSize(8.5);
    doc.setFont('helvetica', 'bold');
    doc.text(
      `#${proj.aegisFinalRank} [${proj.id}] ${proj.name}  |  Ola: ${proj.implementationWave.split(':')[0]}  |  Riesgo: ${proj.riskTier}  |  Compliance: ~${proj.estimatedWeeksToCompliance} sem`,
      17,
      currentY + 5.5
    );

    currentY += 11;

    // Rationale
    doc.setFontSize(7.5);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(71, 85, 105);
    const splitRationale = doc.splitTextToSize(`Diagnóstico Aegis: ${proj.rationale}`, pageWidth - 32);
    doc.text(splitRationale, 17, currentY);
    currentY += splitRationale.length * 3.8 + 2;

    // Critical Points, Activities & Google Cloud Products
    if (proj.criticalPoints && proj.criticalPoints.length > 0) {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.5);
      doc.setTextColor(185, 28, 28); // red-700
      doc.text('Puntos Críticos Normativos:', 17, currentY);
      currentY += 4;
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(51, 65, 85);
      proj.criticalPoints.forEach((cp) => {
        const splitCp = doc.splitTextToSize(`• ${cp}`, pageWidth - 36);
        doc.text(splitCp, 20, currentY);
        currentY += splitCp.length * 3.4;
      });
      currentY += 1.5;
    }

    if (proj.remediationActivities && proj.remediationActivities.length > 0) {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.5);
      doc.setTextColor(30, 64, 175); // blue-800
      doc.text('Actividades a Realizarse (Remediación):', 17, currentY);
      currentY += 4;
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(51, 65, 85);
      proj.remediationActivities.forEach((act) => {
        const splitAct = doc.splitTextToSize(`• ${act}`, pageWidth - 36);
        doc.text(splitAct, 20, currentY);
        currentY += splitAct.length * 3.4;
      });
      currentY += 1.5;
    }

    if (proj.googleCloudProducts && proj.googleCloudProducts.length > 0) {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.5);
      doc.setTextColor(14, 116, 144); // cyan-700
      doc.text(`Productos Google Cloud Mitigadores: ${proj.googleCloudProducts.join(' • ')}`, 17, currentY);
      currentY += 5;
    }

    // Checklist Guardrails Table
    const guardrailRows = proj.guardrailsChecklist.map((g) => [
      g.priority,
      `${g.title}\n[${g.frameworkClause}]`,
      g.detail,
      g.gcpControl,
    ]);

    autoTable(doc, {
      startY: currentY,
      head: [['Prioridad', 'Punto de Control Normativo', 'Requisito Específico', 'Control Prescriptivo Google Cloud']],
      body: guardrailRows,
      theme: 'plain',
      headStyles: {
        fillColor: [226, 232, 240],
        textColor: [51, 65, 85],
        fontSize: 7,
        fontStyle: 'bold',
      },
      styles: {
        fontSize: 6.8,
        cellPadding: 1.5,
      },
      columnStyles: {
        0: { halign: 'center', fontStyle: 'bold', cellWidth: 18 },
        1: { cellWidth: 46, fontStyle: 'bold' },
        2: { cellWidth: 64 },
        3: { cellWidth: 44, textColor: [14, 116, 144] },
      },
      didParseCell: (data: any) => {
        if (data.section === 'body' && data.column.index === 0) {
          const val = String(data.cell.raw);
          if (val === 'CRÍTICO') data.cell.styles.textColor = [220, 38, 38];
          else if (val === 'ALTO') data.cell.styles.textColor = [217, 119, 6];
          else data.cell.styles.textColor = [16, 185, 129];
        }
      },
    });

    currentY = (doc as any).lastAutoTable.finalY + 8;
  });

  // Save the document
  const fileName = `AegisAI_Priorizacion_Inicial_${new Date().toISOString().slice(0, 10)}.pdf`;
  doc.save(fileName);
}

export function exportPrioritizationCSV(result: DeltaPrioritizationResult): void {
  const headers = [
    'Rank_Aegis',
    'Rank_Delta_Original',
    'Desplazamiento_Rank',
    'ID_Proyecto',
    'Nombre_Proyecto',
    'Unidad_Negocio',
    'Impacto_Negocio_X',
    'Factibilidad_Tecnica_Y',
    'Complejidad_Normativa',
    'Viabilidad_Normativa_Z',
    'Aegis_Final_Score',
    'Nivel_Riesgo',
    'Ola_Implementacion',
    'Semanas_Estimadas_Compliance',
    'Puntos_Criticos_Normativos',
    'Actividades_Remediacion',
    'Productos_Google_Cloud',
    'Marcos_Aplicables',
    'Diagnostico_Aegis',
  ];

  const rows = result.projects.map((p) => [
    p.aegisFinalRank,
    p.deltaOriginalRank,
    p.rankShift,
    `"${p.id}"`,
    `"${p.name.replace(/"/g, '""')}"`,
    `"${p.businessUnit.replace(/"/g, '""')}"`,
    p.businessImpact,
    p.technicalFeasibility,
    p.regulatoryComplexity,
    p.regulatoryViability,
    p.aegisFinalScore,
    `"${p.riskTier}"`,
    `"${p.implementationWave}"`,
    p.estimatedWeeksToCompliance,
    `"${(p.criticalPoints || []).join('; ').replace(/"/g, '""')}"`,
    `"${(p.remediationActivities || []).join('; ').replace(/"/g, '""')}"`,
    `"${(p.googleCloudProducts || []).join('; ').replace(/"/g, '""')}"`,
    `"${p.frameworksTriggered.join('; ')}"`,
    `"${p.rationale.replace(/"/g, '""')}"`,
  ]);

  const csvContent = '\uFEFF' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', `AegisAI_Priorizacion_Inicial_Delta_${new Date().toISOString().slice(0, 10)}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
