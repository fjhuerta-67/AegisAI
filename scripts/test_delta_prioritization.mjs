import assert from 'node:assert';
import {
  ANALYTICAL_PERSPECTIVES,
  SAMPLE_DELTA_RETAIL_PROJECTS,
  SAMPLE_DELTA_BANKING_PROJECTS,
  SAMPLE_DELTA_LOGISTICS_PROJECTS,
  calculateAegisPrioritization,
} from '../src/lib/deltaPrioritizerEngine.ts';

console.log('🧪 Iniciando verificación del motor de Priorización Inicial (Delta 3D)...');

// Test 1: Perspectives definition
assert.strictEqual(Object.keys(ANALYTICAL_PERSPECTIVES).length, 5, 'Debe haber exactamente 5 perspectivas analíticas');
console.log('✅ Test 1: 5 perspectivas analíticas registradas correctamente.');

// Test 2: Standard perspective calculation on Retail dataset
const retailResult = calculateAegisPrioritization(
  SAMPLE_DELTA_RETAIL_PROJECTS,
  'delta_standard',
  { businessImpact: 40, technicalFeasibility: 30, regulatoryViability: 30 }
);

assert.strictEqual(retailResult.projects.length, 8, 'El dataset Retail debe tener 8 proyectos');
assert.strictEqual(retailResult.projects[0].aegisFinalRank, 1, 'El primer proyecto debe tener rank #1');
assert.strictEqual(retailResult.summary.totalProjects, 8, 'Total proyectos debe ser 8');
assert(retailResult.summary.wave1Count > 0, 'Debe haber al menos 1 proyecto en Ola 1');
console.log(`✅ Test 2: Dataset Retail procesado exitosamente. Ola 1: ${retailResult.summary.wave1Count}, Ola 2: ${retailResult.summary.wave2Count}, Ola 3: ${retailResult.summary.wave3Count}`);

// Test 3: Rank shift calculation
const hasShifts = retailResult.projects.some(p => p.rankShift !== 0);
assert(hasShifts, 'Debe haber proyectos con desplazamiento de ranking (rankShift != 0)');
console.log('✅ Test 3: Desplazamiento de ranking (rankShift) calculado correctamente.');

// Test 4: Prescriptive guardrails attachment
const projWithGuardrails = retailResult.projects.find(p => p.guardrailsChecklist.length > 0);
assert(projWithGuardrails, 'Los proyectos deben tener checklists prescriptivos');
assert(projWithGuardrails.guardrailsChecklist[0].gcpControl, 'Cada guardrail debe incluir un control prescriptivo de Google Cloud');
console.log(`✅ Test 4: Controles prescriptivos GCP asignados correctamente (Ejemplo: ${projWithGuardrails.guardrailsChecklist[0].gcpControl})`);

// Test 5: Banking perspective with CNBV focus
const bankingResult = calculateAegisPrioritization(
  SAMPLE_DELTA_BANKING_PROJECTS,
  'banking_finance'
);
assert.strictEqual(bankingResult.perspectiveConfig.id, 'banking_finance');
assert(bankingResult.summary.criticalRiskCount >= 1, 'En Banca debe identificarse riesgo crítico');
console.log(`✅ Test 5: Perspectiva Banca CNBV evaluada con ${bankingResult.summary.criticalRiskCount} riesgos críticos.`);

console.log('\n🎉 ¡TODOS LOS TESTS DEL MOTOR DE PRIORIZACIÓN DELTA PASARON CON ÉXITO!');
