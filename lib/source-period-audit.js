/**
 * Period correction for the 02.12.2026 intake. Keep the immutable accepted
 * source data and historical components; do not manufacture a corrected MO table.
 * November regional totals were supplied by the user after a row-date audit.
 * They are explicitly provisional until the primary workbooks are reprocessed.
 */
export const novemberPeriodAudit = {
  birth: {
    originalNumerator: 29355, originalDenominator: 29397,
    numerator: 29326, denominator: 29353, excludedRecords: 44,
    date: "02.12.2026", period: "01.01–01.12.2026",
    previousDate: "26.11.2026",
    note: "В выгрузке от 02.12.2026 по результатам проверки дат событий выявлены 44 записи о рождении за 01.12.2026. Основной набор содержит декабрьские записи и является оперативным, не закрытым ноябрьским. Приведённый отдельно ноябрьский итог по РТ требует повторной сверки с первичными строками по МО."
  },
  death: {
    originalNumerator: 37778, originalDenominator: 38085,
    numerator: 37732, denominator: 37973, excludedRecords: 112,
    date: "02.12.2026", period: "01.01–02.12.2026",
    previousDate: "26.11.2026",
    note: "В выгрузке от 02.12.2026 по результатам проверки дат событий выявлены 112 записей о смерти за 01–02.12.2026. Основной набор содержит декабрьские записи и является оперативным, не закрытым ноябрьским. Приведённый отдельно ноябрьский итог по РТ требует повторной сверки с первичными строками по МО."
  },
};
export const stationaryPeriodAudit = {
  date:"02.12.2026", period:"январь–декабрь 2026",
  novemberDate:"30.11.2026", novemberPeriod:"январь–ноябрь 2026",
  novemberObjects: {fact:272, plan:272},
  novemberSubunits: {fact:689, plan:754},
  sourceCommit:"7ed898287ab21c1dcaea5e05893ba794a9982970",
  note:"BI ЕГИСЗ, выгрузка 02.12.2026: внутри отчёта указан период «Январь–Декабрь», несмотря на ноябрь в имени файла. Текущий результат оперативный; предыдущий ноябрьский срез 30.11 сохранён отдельно. Федеральные объекты контроля и СП не смешиваются."
};
export function applySourcePeriodAudit(data) {
  const result={...data};
  for (const [id,audit] of Object.entries(novemberPeriodAudit)) {
    const row=data[id];
    if(row?.date==="30.11.2026" && row.numerator===audit.originalNumerator && row.denominator===audit.originalDenominator) {
      result[id]={...row,date:audit.date,period:audit.period,periodKind:"cumulative",note:audit.note};
    }
  }
  const stationary=data.tvspStationary;
  if(stationary?.date===stationaryPeriodAudit.date && stationary.period===stationaryPeriodAudit.period) {
    result.tvspStationary={...stationary,note:stationaryPeriodAudit.note};
  }
  return result;
}
export function hasAuditedCertificateSnapshot(id, data) {
  const a=novemberPeriodAudit[id];
  return Boolean(a && data && data.numerator===a.originalNumerator && data.denominator===a.originalDenominator && (data.date==="30.11.2026" || data.date===a.date));
}
