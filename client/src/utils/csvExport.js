/**
 * Generate and trigger browser download of a CSV file containing recent historical readings.
 */
export function exportReadingsToCSV(historyMap, selectedNodeId) {
  const headers = [
    'Timestamp',
    'Node ID',
    'Node Name',
    'PM2.5 (ug/m3)',
    'PM10 (ug/m3)',
    'Gas/VOC (ppm)',
    'Noise (dB)',
    'Energy (kWh)',
    'Waste Fill (%)',
    'Air Score',
    'Noise Score',
    'Energy Score',
    'Waste Score',
    'Sustainability Index',
  ];

  let rows = [];
  if (selectedNodeId === 'all') {
    for (const nodeList of Object.values(historyMap || {})) {
      rows.push(...nodeList);
    }
    rows.sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));
  } else {
    rows = [...(historyMap?.[selectedNodeId] || [])];
  }

  if (rows.length === 0) return false;

  const escapeCsv = (value) => {
    const str = String(value ?? '');
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const csvLines = [
    headers.join(','),
    ...rows.map((r) =>
      [
        r.timestamp,
        r.nodeId,
        r.nodeName,
        r.pm25,
        r.pm10,
        r.gas_ppm,
        r.noise_db,
        r.energy_kwh,
        r.waste_fill_pct,
        r.scores?.airScore ?? '',
        r.scores?.noiseScore ?? '',
        r.scores?.energyScore ?? '',
        r.scores?.wasteScore ?? '',
        r.sustainabilityIndex ?? '',
      ]
        .map(escapeCsv)
        .join(',')
    ),
  ];

  const blob = new Blob([csvLines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const dateTag = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-');
  link.href = url;
  link.setAttribute('download', `eco-telemetry-${selectedNodeId}-${dateTag}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
  return true;
}
