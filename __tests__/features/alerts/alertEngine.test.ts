import {
  buildSystemRulesForParcel,
  evaluateBatch,
  evaluateCondition,
  evaluateReading,
  isInCooldown,
  renderTemplate,
  ruleAppliesToParcel,
} from '@/features/alerts/alertEngine';
import type {
  Alert,
  AlertRule,
  Farm,
  SensorReading,
  ThresholdMap,
  Zone,
} from '@/types';

const farm: Farm = {
  id: 'f_001',
  ownerId: 'u_001',
  name: 'Finca Test',
  location: { latitude: 0, longitude: 0 },
  areaHectares: 1,
  zoneIds: ['z_001'],
  createdAt: '2026-01-01T00:00:00.000Z',
};

const parcel: Zone = {
  id: 'z_001',
  farmId: 'f_001',
  name: 'Parcela Test',
  crop: 'tomato',
  areaHectares: 0.1,
  plantCount: 100,
  status: 'growing',
  deviceIds: [],
  sensorIds: [],
  cameraStreamIds: [],
  createdAt: '2026-01-01T00:00:00.000Z',
};

function reading(overrides: Partial<SensorReading> = {}): SensorReading {
  return {
    id: 'r_1',
    zoneId: 'z_001',
    sensorId: 's_001',
    metric: 'soil_moisture',
    value: 50,
    unit: '%',
    takenAt: '2026-05-06T12:00:00.000Z',
    ...overrides,
  };
}

function rule(overrides: Partial<AlertRule> = {}): AlertRule {
  return {
    id: 'ar_test',
    name: 'Test rule',
    source: 'user',
    enabled: true,
    scope: { kind: 'parcel', farmId: 'f_001', parcelId: 'z_001' },
    metric: 'soil_moisture',
    category: 'sensor',
    severity: 'warning',
    comparator: 'below',
    threshold: 35,
    durationMinutes: 0,
    cooldownMinutes: 30,
    channels: ['in_app'],
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  };
}

describe('ruleAppliesToParcel', () => {
  it('global aplica a cualquier parcela', () => {
    expect(ruleAppliesToParcel({ kind: 'global' }, parcel)).toBe(true);
  });
  it('farm aplica si farmId coincide', () => {
    expect(ruleAppliesToParcel({ kind: 'farm', farmId: 'f_001' }, parcel)).toBe(true);
    expect(ruleAppliesToParcel({ kind: 'farm', farmId: 'f_002' }, parcel)).toBe(false);
  });
  it('parcel aplica solo si parcelId coincide', () => {
    expect(
      ruleAppliesToParcel({ kind: 'parcel', farmId: 'f_001', parcelId: 'z_001' }, parcel),
    ).toBe(true);
    expect(
      ruleAppliesToParcel({ kind: 'parcel', farmId: 'f_001', parcelId: 'z_002' }, parcel),
    ).toBe(false);
  });
});

describe('evaluateCondition', () => {
  it('below dispara cuando value < threshold', () => {
    const r = rule({ comparator: 'below', threshold: 35 });
    expect(evaluateCondition(r, reading({ value: 30 }))).not.toBeNull();
    expect(evaluateCondition(r, reading({ value: 40 }))).toBeNull();
  });

  it('above dispara cuando value > threshold', () => {
    const r = rule({ comparator: 'above', threshold: 80 });
    expect(evaluateCondition(r, reading({ value: 85 }))).not.toBeNull();
    expect(evaluateCondition(r, reading({ value: 70 }))).toBeNull();
  });

  it('out_of_range dispara fuera de [min,max]', () => {
    const r = rule({
      comparator: 'out_of_range',
      threshold: undefined,
      thresholdMin: 40,
      thresholdMax: 70,
    });
    expect(evaluateCondition(r, reading({ value: 30 }))).not.toBeNull();
    expect(evaluateCondition(r, reading({ value: 80 }))).not.toBeNull();
    expect(evaluateCondition(r, reading({ value: 50 }))).toBeNull();
  });

  it('rule de otra métrica no dispara', () => {
    const r = rule({ metric: 'air_temperature', threshold: 30 });
    expect(evaluateCondition(r, reading({ metric: 'soil_moisture', value: 5 }))).toBeNull();
  });
});

describe('evaluateReading', () => {
  it('crea alerta cuando se rompe el umbral', () => {
    const decision = evaluateReading(reading({ value: 20 }), {
      parcel,
      farm,
      rules: [rule()],
      existingAlerts: [],
      now: new Date('2026-05-06T12:00:00Z'),
    });
    expect(decision.toCreate).toHaveLength(1);
    expect(decision.toCreate[0].alert.severity).toBe('warning');
    expect(decision.toCreate[0].alert.trigger?.value).toBe(20);
    expect(decision.toCreate[0].alert.trigger?.thresholdValue).toBe(35);
  });

  it('no crea duplicado dentro del cooldown', () => {
    const existing: Alert = {
      id: 'a_001',
      farmId: 'f_001',
      zoneId: 'z_001',
      ruleId: 'ar_test',
      category: 'sensor',
      severity: 'warning',
      status: 'active',
      title: '...',
      message: '...',
      createdAt: '2026-05-06T11:50:00.000Z',
    };
    const decision = evaluateReading(reading({ value: 20 }), {
      parcel,
      farm,
      rules: [rule({ cooldownMinutes: 30 })],
      existingAlerts: [existing],
      now: new Date('2026-05-06T12:00:00Z'),
    });
    expect(decision.toCreate).toHaveLength(0);
  });

  it('auto-resuelve cuando la lectura vuelve al rango', () => {
    const existing: Alert = {
      id: 'a_001',
      farmId: 'f_001',
      zoneId: 'z_001',
      ruleId: 'ar_test',
      category: 'sensor',
      severity: 'warning',
      status: 'active',
      title: '...',
      message: '...',
      createdAt: '2026-05-06T11:50:00.000Z',
    };
    const decision = evaluateReading(reading({ value: 60 }), {
      parcel,
      farm,
      rules: [rule()],
      existingAlerts: [existing],
      now: new Date('2026-05-06T12:00:00Z'),
    });
    expect(decision.toCreate).toHaveLength(0);
    expect(decision.toUpdate).toHaveLength(1);
    expect(decision.toUpdate[0].patch.status).toBe('resolved');
  });

  it('regla deshabilitada no dispara', () => {
    const decision = evaluateReading(reading({ value: 20 }), {
      parcel,
      farm,
      rules: [rule({ enabled: false })],
      existingAlerts: [],
    });
    expect(decision.toCreate).toHaveLength(0);
  });

  it('regla con scope distinto no aplica', () => {
    const decision = evaluateReading(reading({ value: 20 }), {
      parcel,
      farm,
      rules: [rule({ scope: { kind: 'parcel', farmId: 'f_001', parcelId: 'z_999' } })],
      existingAlerts: [],
    });
    expect(decision.toCreate).toHaveLength(0);
  });
});

describe('isInCooldown', () => {
  it('true si hay alerta reciente activa', () => {
    const r = rule({ cooldownMinutes: 30 });
    const recent: Alert = {
      id: 'a_001',
      farmId: 'f_001',
      zoneId: 'z_001',
      ruleId: 'ar_test',
      category: 'sensor',
      severity: 'warning',
      status: 'active',
      title: '',
      message: '',
      createdAt: '2026-05-06T11:50:00.000Z',
    };
    expect(isInCooldown(r, 'z_001', [recent], new Date('2026-05-06T12:00:00Z'))).toBe(true);
  });

  it('false si la alerta está resuelta', () => {
    const r = rule({ cooldownMinutes: 30 });
    const resolved: Alert = {
      id: 'a_001',
      farmId: 'f_001',
      zoneId: 'z_001',
      ruleId: 'ar_test',
      category: 'sensor',
      severity: 'warning',
      status: 'resolved',
      title: '',
      message: '',
      createdAt: '2026-05-06T11:50:00.000Z',
    };
    expect(isInCooldown(r, 'z_001', [resolved], new Date('2026-05-06T12:00:00Z'))).toBe(false);
  });

  it('false si pasó el cooldown', () => {
    const r = rule({ cooldownMinutes: 30 });
    const old: Alert = {
      id: 'a_001',
      farmId: 'f_001',
      zoneId: 'z_001',
      ruleId: 'ar_test',
      category: 'sensor',
      severity: 'warning',
      status: 'active',
      title: '',
      message: '',
      createdAt: '2026-05-06T10:00:00.000Z',
    };
    expect(isInCooldown(r, 'z_001', [old], new Date('2026-05-06T12:00:00Z'))).toBe(false);
  });
});

describe('renderTemplate', () => {
  it('reemplaza tokens', () => {
    const tpl = '{parcel} ({farm}): valor={value}, umbral={threshold}';
    const out = renderTemplate(tpl, {
      parcel,
      farm,
      trigger: {
        metric: 'soil_moisture',
        value: 30,
        unit: '%',
        comparator: 'below',
        thresholdValue: 35,
      },
    });
    expect(out).toBe('Parcela Test (Finca Test): valor=30%, umbral=35');
  });

  it('tokens desconocidos quedan igual', () => {
    expect(
      renderTemplate('hola {desconocido}', {
        parcel,
        farm,
        trigger: { metric: 'soil_moisture', value: 1, unit: '%', comparator: 'below' },
      }),
    ).toContain('{desconocido}');
  });
});

describe('buildSystemRulesForParcel', () => {
  it('genera 4 reglas por métrica con todos los umbrales', () => {
    const thresholds: ThresholdMap = {
      soil_moisture: {
        metric: 'soil_moisture',
        unit: '%',
        enabled: true,
        criticalMin: 25,
        idealMin: 60,
        idealMax: 80,
        criticalMax: 95,
      },
    };
    const rules = buildSystemRulesForParcel({ parcel, thresholds });
    expect(rules).toHaveLength(4);
    expect(rules.map((r) => r.severity).sort()).toEqual(['critical', 'critical', 'warning', 'warning']);
  });

  it('omite métricas deshabilitadas', () => {
    const thresholds: ThresholdMap = {
      soil_moisture: {
        metric: 'soil_moisture',
        unit: '%',
        enabled: false,
        criticalMin: 25,
        idealMin: 60,
        idealMax: 80,
        criticalMax: 95,
      },
    };
    expect(buildSystemRulesForParcel({ parcel, thresholds })).toHaveLength(0);
  });

  it('genera solo las reglas para los umbrales presentes', () => {
    const thresholds: ThresholdMap = {
      humidity: {
        metric: 'humidity',
        unit: '%',
        enabled: true,
        idealMax: 80, // solo high
      },
    };
    const rules = buildSystemRulesForParcel({ parcel, thresholds });
    expect(rules).toHaveLength(1);
    expect(rules[0].comparator).toBe('above');
    expect(rules[0].threshold).toBe(80);
  });

  it('source y sourceParcelId se setean', () => {
    const thresholds: ThresholdMap = {
      soil_moisture: { metric: 'soil_moisture', unit: '%', enabled: true, criticalMin: 25 },
    };
    const rules = buildSystemRulesForParcel({ parcel, thresholds });
    expect(rules[0].source).toBe('system');
    expect(rules[0].sourceParcelId).toBe('z_001');
    expect(rules[0].id).toContain('z_001');
  });
});

describe('evaluateBatch', () => {
  it('respeta cooldown dentro del mismo lote', () => {
    const decision = evaluateBatch(
      [reading({ id: 'r1', value: 20 }), reading({ id: 'r2', value: 18 })],
      {
        parcel,
        farm,
        rules: [rule({ cooldownMinutes: 30 })],
        existingAlerts: [],
        now: new Date('2026-05-06T12:00:00Z'),
      },
    );
    // Solo la primera lectura genera alerta; la segunda cae en cooldown.
    expect(decision.toCreate).toHaveLength(1);
  });
});
