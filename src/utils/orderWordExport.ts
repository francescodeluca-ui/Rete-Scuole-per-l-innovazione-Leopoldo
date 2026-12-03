import {
  Document,
  Packer,
  Paragraph,
  TextRun,
  Table,
  TableRow,
  TableCell,
  WidthType,
  BorderStyle,
  AlignmentType,
  ShadingType
} from 'docx';
import { PurchaseOrder, SchoolLetterheadConfig } from '../types';
import { calculateOrderIvaBreakdown } from './ivaBreakdown';

/**
 * Genera il file Word (.docx) ufficiale del Buono d'Ordine (Singolo o Collettivo)
 * per l'I.S.I.S. "Leopoldo II di Lorena" di Grosseto con P.IVA, Codice Univoco e Email istituzionali.
 */
export async function generatePurchaseOrderWordDocx(
  order: PurchaseOrder,
  schoolYear: string = '2026/27',
  letterhead?: SchoolLetterheadConfig | null
): Promise<Blob> {
  const tableBorder = {
    style: BorderStyle.SINGLE,
    size: 4,
    color: '94A3B8'
  };

  const bordersConfig = {
    top: tableBorder,
    bottom: tableBorder,
    left: tableBorder,
    right: tableBorder,
    insideHorizontal: tableBorder,
    insideVertical: tableBorder
  };

  const noBorders = {
    top: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
    bottom: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
    left: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
    right: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
    insideHorizontal: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
    insideVertical: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' }
  };

  const effectiveCF = letterhead?.fiscalCode || '00224160531';
  const effectiveCM = letterhead?.mechanographicCode || 'GRIS00600C';
  const effectiveOfficeCode = letterhead?.uniqueOfficeCode || 'UFT7MY';
  const effectiveEmail = letterhead?.email || 'gris00600c@istruzione.it';
  const effectivePEC = letterhead?.pec || 'gris00600c@pec.istruzione.it';

  const formattedDate = (() => {
    try {
      return new Date(order.orderDate).toLocaleDateString('it-IT', {
        day: '2-digit',
        month: 'long',
        year: 'numeric'
      });
    } catch {
      return order.orderDate;
    }
  })();

  const isCollective = order.items.length > 1;
  const ivaBreakdown = calculateOrderIvaBreakdown(
    order.items,
    order.ivaRate ?? 22,
    order.subtotal,
    order.totalAmount
  );

  // Tabella Intestazione Ordine + Dati Fornitore
  const metaAndSupplierTable = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    borders: bordersConfig,
    rows: [
      new TableRow({
        children: [
          new TableCell({
            width: { size: 50, type: WidthType.PERCENTAGE },
            shading: { type: ShadingType.CLEAR, fill: 'F8FAFC' },
            children: [
              new Paragraph({
                spacing: { after: 60 },
                children: [
                  new TextRun({
                    text: 'ESTREMI ORDINE & TRACCIABILITÀ',
                    bold: true,
                    size: 18,
                    color: '1E3A8A'
                  })
                ]
              }),
              new Paragraph({
                children: [
                  new TextRun({ text: 'Numero Ordine: ', bold: true, size: 18 }),
                  new TextRun({ text: order.orderNumber, bold: true, size: 19, color: '0F172A' })
                ]
              }),
              new Paragraph({
                children: [
                  new TextRun({ text: 'Data Emissione: ', bold: true, size: 17 }),
                  new TextRun({ text: formattedDate, size: 17 })
                ]
              }),
              new Paragraph({
                children: [
                  new TextRun({ text: 'Codice CIG (L. 136/2010): ', bold: true, size: 18 }),
                  new TextRun({
                    text: order.cigCode || 'DA DEFINIRE',
                    bold: true,
                    font: 'Courier New',
                    size: 19,
                    color: '1D4ED8'
                  })
                ]
              }),
              new Paragraph({
                children: [
                  new TextRun({ text: 'Capitolo di Bilancio: ', bold: true, size: 17 }),
                  new TextRun({ text: order.financialChapter || 'A01/01 - Funzionamento Generale', size: 17 })
                ]
              }),
              new Paragraph({
                children: [
                  new TextRun({ text: 'Consegna Prevista: ', bold: true, size: 17 }),
                  new TextRun({ text: order.expectedDeliveryDate || 'Entro 10 gg lavorativi', size: 17 })
                ]
              }),
              new Paragraph({
                children: [
                  new TextRun({ text: 'Istruttoria: ', bold: true, size: 16, color: '475569' }),
                  new TextRun({
                    text: order.createdBy || 'Assistente Amministrativo (Ufficio Acquisti)',
                    size: 16,
                    color: '475569'
                  })
                ]
              })
            ]
          }),
          new TableCell({
            width: { size: 50, type: WidthType.PERCENTAGE },
            shading: { type: ShadingType.CLEAR, fill: 'EFF6FF' },
            children: [
              new Paragraph({
                spacing: { after: 60 },
                children: [
                  new TextRun({
                    text: 'SPETT.LE FORNITORE AFFIDATARIO',
                    bold: true,
                    size: 18,
                    color: '1E3A8A'
                  })
                ]
              }),
              new Paragraph({
                children: [
                  new TextRun({
                    text: order.supplierName || 'Ditta Fornitrice',
                    bold: true,
                    size: 20,
                    color: '0F172A'
                  })
                ]
              }),
              ...(order.supplierPiva
                ? [
                    new Paragraph({
                      children: [
                        new TextRun({ text: 'P.IVA / C.F.: ', bold: true, size: 17 }),
                        new TextRun({ text: order.supplierPiva, font: 'Courier New', size: 17 })
                      ]
                    })
                  ]
                : []),
              ...(order.supplierAddress
                ? [
                    new Paragraph({
                      children: [
                        new TextRun({ text: 'Sede / Indirizzo: ', bold: true, size: 17 }),
                        new TextRun({ text: order.supplierAddress, size: 17 })
                      ]
                    })
                  ]
                : []),
              new Paragraph({
                children: [
                  new TextRun({ text: 'Email / PEC: ', bold: true, size: 17 }),
                  new TextRun({
                    text: order.supplierEmail || 'N/D',
                    size: 17,
                    color: '1D4ED8'
                  })
                ]
              }),
              ...(order.supplierPhone
                ? [
                    new Paragraph({
                      children: [
                        new TextRun({ text: 'Telefono: ', bold: true, size: 17 }),
                        new TextRun({ text: order.supplierPhone, size: 17 })
                      ]
                    })
                  ]
                : []),
              ...(order.supplierMepaCode
                ? [
                    new Paragraph({
                      children: [
                        new TextRun({ text: 'Cod. MePA: ', bold: true, size: 16, color: '475569' }),
                        new TextRun({ text: order.supplierMepaCode, font: 'Courier New', size: 16, color: '475569' })
                      ]
                    })
                  ]
                : [])
            ]
          })
        ]
      })
    ]
  });

  // Tabella Articoli (singolo o collettivo — senza colonna REQ/Riferimento interno non necessaria al fornitore)
  const itemsHeaderRow = new TableRow({
    tableHeader: true,
    children: [
      new TableCell({
        width: { size: 6, type: WidthType.PERCENTAGE },
        shading: { type: ShadingType.CLEAR, fill: '1E3A8A' },
        children: [
          new Paragraph({
            alignment: AlignmentType.CENTER,
            children: [new TextRun({ text: 'N.', bold: true, color: 'FFFFFF', size: 17 })]
          })
        ]
      }),
      new TableCell({
        width: { size: 42, type: WidthType.PERCENTAGE },
        shading: { type: ShadingType.CLEAR, fill: '1E3A8A' },
        children: [
          new Paragraph({
            alignment: AlignmentType.LEFT,
            children: [new TextRun({ text: 'Descrizione Bene & Plesso', bold: true, color: 'FFFFFF', size: 17 })]
          })
        ]
      }),
      new TableCell({
        width: { size: 13, type: WidthType.PERCENTAGE },
        shading: { type: ShadingType.CLEAR, fill: '1E3A8A' },
        children: [
          new Paragraph({
            alignment: AlignmentType.CENTER,
            children: [new TextRun({ text: 'Q.tà & U.M.', bold: true, color: 'FFFFFF', size: 17 })]
          })
        ]
      }),
      new TableCell({
        width: { size: 13, type: WidthType.PERCENTAGE },
        shading: { type: ShadingType.CLEAR, fill: '1E3A8A' },
        children: [
          new Paragraph({
            alignment: AlignmentType.RIGHT,
            children: [new TextRun({ text: 'Prezzo Unit.', bold: true, color: 'FFFFFF', size: 17 })]
          })
        ]
      }),
      new TableCell({
        width: { size: 9, type: WidthType.PERCENTAGE },
        shading: { type: ShadingType.CLEAR, fill: '1E3A8A' },
        children: [
          new Paragraph({
            alignment: AlignmentType.CENTER,
            children: [new TextRun({ text: 'IVA', bold: true, color: 'FFFFFF', size: 17 })]
          })
        ]
      }),
      new TableCell({
        width: { size: 17, type: WidthType.PERCENTAGE },
        shading: { type: ShadingType.CLEAR, fill: '1E3A8A' },
        children: [
          new Paragraph({
            alignment: AlignmentType.RIGHT,
            children: [new TextRun({ text: 'Totale Imponibile', bold: true, color: 'FFFFFF', size: 17 })]
          })
        ]
      })
    ]
  });

  const itemsBodyRows = order.items.map((item, idx) => {
    const bgShading = idx % 2 === 1 ? 'F8FAFC' : 'FFFFFF';
    const rowIva = item.ivaRate ?? order.ivaRate ?? 22;

    return new TableRow({
      children: [
        new TableCell({
          width: { size: 6, type: WidthType.PERCENTAGE },
          shading: { type: ShadingType.CLEAR, fill: bgShading },
          children: [
            new Paragraph({
              alignment: AlignmentType.CENTER,
              children: [new TextRun({ text: String(idx + 1), bold: true, size: 17 })]
            })
          ]
        }),
        new TableCell({
          width: { size: 42, type: WidthType.PERCENTAGE },
          shading: { type: ShadingType.CLEAR, fill: bgShading },
          children: [
            new Paragraph({
              children: [
                new TextRun({ text: item.name, bold: true, size: 18 }),
                ...(item.targetBuilding
                  ? [
                      new TextRun({
                        text: `\nDestinazione: ${item.targetBuilding}`,
                        italics: true,
                        size: 15,
                        color: '475569'
                      })
                    ]
                  : [])
              ]
            })
          ]
        }),
        new TableCell({
          width: { size: 13, type: WidthType.PERCENTAGE },
          shading: { type: ShadingType.CLEAR, fill: bgShading },
          children: [
            new Paragraph({
              alignment: AlignmentType.CENTER,
              children: [
                new TextRun({ text: `${item.quantity} `, bold: true, size: 18 }),
                new TextRun({ text: item.unit || 'pz', size: 16, color: '334155' })
              ]
            })
          ]
        }),
        new TableCell({
          width: { size: 13, type: WidthType.PERCENTAGE },
          shading: { type: ShadingType.CLEAR, fill: bgShading },
          children: [
            new Paragraph({
              alignment: AlignmentType.RIGHT,
              children: [new TextRun({ text: `€ ${item.unitPrice.toFixed(2)}`, size: 17 })]
            })
          ]
        }),
        new TableCell({
          width: { size: 9, type: WidthType.PERCENTAGE },
          shading: { type: ShadingType.CLEAR, fill: bgShading },
          children: [
            new Paragraph({
              alignment: AlignmentType.CENTER,
              children: [new TextRun({ text: `${rowIva}%`, size: 17, color: '334155' })]
            })
          ]
        }),
        new TableCell({
          width: { size: 17, type: WidthType.PERCENTAGE },
          shading: { type: ShadingType.CLEAR, fill: bgShading },
          children: [
            new Paragraph({
              alignment: AlignmentType.RIGHT,
              children: [new TextRun({ text: `€ ${item.total.toFixed(2)}`, bold: true, size: 18 })]
            })
          ]
        })
      ]
    });
  });

  const itemsTable = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    borders: bordersConfig,
    rows: [itemsHeaderRow, ...itemsBodyRows]
  });

  // Tabella Riepilogo Economico con dettaglio aliquote IVA separate (4%, 5%, 10%, 22%) + Totale IVA
  const ivaBreakdownRows = ivaBreakdown.allRates.map(
    (entry) =>
      new TableRow({
        children: [
          new TableCell({
            width: { size: 62, type: WidthType.PERCENTAGE },
            shading: { type: ShadingType.CLEAR, fill: 'F8FAFC' },
            children: [
              new Paragraph({
                alignment: AlignmentType.RIGHT,
                children: [
                  new TextRun({
                    text:
                      entry.taxable > 0
                        ? `IVA ${entry.rate}% (su € ${entry.taxable.toFixed(2)}):`
                        : `IVA ${entry.rate}%:`,
                    bold: entry.ivaAmount > 0,
                    size: 17,
                    color: entry.ivaAmount > 0 ? '1E293B' : '64748B'
                  })
                ]
              })
            ]
          }),
          new TableCell({
            width: { size: 38, type: WidthType.PERCENTAGE },
            shading: { type: ShadingType.CLEAR, fill: 'F8FAFC' },
            children: [
              new Paragraph({
                alignment: AlignmentType.RIGHT,
                children: [
                  new TextRun({
                    text: `€ ${entry.ivaAmount.toFixed(2)}`,
                    bold: entry.ivaAmount > 0,
                    size: 17,
                    color: entry.ivaAmount > 0 ? '0F172A' : '64748B'
                  })
                ]
              })
            ]
          })
        ]
      })
  );

  const totalsTable = new Table({
    width: { size: 64, type: WidthType.PERCENTAGE },
    alignment: AlignmentType.RIGHT,
    borders: bordersConfig,
    rows: [
      new TableRow({
        children: [
          new TableCell({
            width: { size: 62, type: WidthType.PERCENTAGE },
            shading: { type: ShadingType.CLEAR, fill: 'F8FAFC' },
            children: [
              new Paragraph({
                alignment: AlignmentType.RIGHT,
                children: [new TextRun({ text: 'Totale Imponibile Merce:', bold: true, size: 18, color: '334155' })]
              })
            ]
          }),
          new TableCell({
            width: { size: 38, type: WidthType.PERCENTAGE },
            shading: { type: ShadingType.CLEAR, fill: 'F8FAFC' },
            children: [
              new Paragraph({
                alignment: AlignmentType.RIGHT,
                children: [new TextRun({ text: `€ ${ivaBreakdown.subtotal.toFixed(2)}`, bold: true, size: 18 })]
              })
            ]
          })
        ]
      }),
      ...ivaBreakdownRows,
      new TableRow({
        children: [
          new TableCell({
            width: { size: 62, type: WidthType.PERCENTAGE },
            shading: { type: ShadingType.CLEAR, fill: 'EFF6FF' },
            children: [
              new Paragraph({
                alignment: AlignmentType.RIGHT,
                children: [
                  new TextRun({ text: 'Totale IVA:', bold: true, size: 18, color: '1E3A8A' })
                ]
              })
            ]
          }),
          new TableCell({
            width: { size: 38, type: WidthType.PERCENTAGE },
            shading: { type: ShadingType.CLEAR, fill: 'EFF6FF' },
            children: [
              new Paragraph({
                alignment: AlignmentType.RIGHT,
                children: [
                  new TextRun({
                    text: `€ ${ivaBreakdown.totalIva.toFixed(2)}`,
                    bold: true,
                    size: 18,
                    color: '1E3A8A'
                  })
                ]
              })
            ]
          })
        ]
      }),
      new TableRow({
        children: [
          new TableCell({
            width: { size: 62, type: WidthType.PERCENTAGE },
            shading: { type: ShadingType.CLEAR, fill: '1E3A8A' },
            children: [
              new Paragraph({
                alignment: AlignmentType.RIGHT,
                children: [
                  new TextRun({
                    text: 'TOTALE ORDINE (IVA INCLUSA):',
                    bold: true,
                    size: 19,
                    color: 'FFFFFF'
                  })
                ]
              })
            ]
          }),
          new TableCell({
            width: { size: 38, type: WidthType.PERCENTAGE },
            shading: { type: ShadingType.CLEAR, fill: '1E3A8A' },
            children: [
              new Paragraph({
                alignment: AlignmentType.RIGHT,
                children: [
                  new TextRun({
                    text: `€ ${ivaBreakdown.totalAmount.toFixed(2)}`,
                    bold: true,
                    size: 21,
                    color: 'FFFFFF'
                  })
                ]
              })
            ]
          })
        ]
      })
    ]
  });

  // Tabella Firma RUP
  const signaturesTable = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    borders: noBorders,
    rows: [
      new TableRow({
        children: [
          new TableCell({
            width: { size: 45, type: WidthType.PERCENTAGE },
            children: [new Paragraph({ text: '' })]
          }),
          new TableCell({
            width: { size: 55, type: WidthType.PERCENTAGE },
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [
                  new TextRun({
                    text: 'Il Responsabile Unico del Progetto (R.U.P.)',
                    bold: true,
                    size: 18,
                    color: '1E3A8A'
                  })
                ]
              }),
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [
                  new TextRun({ text: 'Il Dirigente Scolastico', bold: true, size: 18, color: '0F172A' })
                ]
              }),
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [
                  new TextRun({ text: 'Prof. Claudio Simoni', bold: true, size: 21, color: '0F172A' })
                ]
              }),
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [
                  new TextRun({
                    text: '\n\n_________________________________________',
                    color: '94A3B8',
                    size: 16
                  })
                ]
              }),
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [
                  new TextRun({
                    text: '(Firma digitale o autografa)',
                    italics: true,
                    size: 15,
                    color: '64748B'
                  })
                ]
              })
            ]
          })
        ]
      })
    ]
  });

  const doc = new Document({
    sections: [
      {
        properties: {
          page: {
            margin: {
              top: 900,
              bottom: 900,
              left: 1000,
              right: 1000
            }
          }
        },
        children: [
          // Intestazione Istituzionale Completa
          new Paragraph({
            alignment: AlignmentType.CENTER,
            children: [
              new TextRun({
                text: "MINISTERO DELL'ISTRUZIONE E DEL MERITO",
                bold: true,
                size: 20,
                color: '1E3A8A'
              })
            ]
          }),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            children: [
              new TextRun({
                text: 'ISTITUTO STATALE DI ISTRUZIONE SUPERIORE',
                size: 18,
                color: '334155'
              })
            ]
          }),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            children: [
              new TextRun({
                text: '"LEOPOLDO II DI LORENA"',
                bold: true,
                size: 28,
                color: '0F172A'
              })
            ]
          }),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            children: [
              new TextRun({
                text: `Cod. Mecc.: ${effectiveCM} • P.IVA / C.F.: ${effectiveCF} • Codice Univoco Ufficio: ${effectiveOfficeCode}`,
                bold: true,
                size: 17,
                color: '1E293B'
              })
            ]
          }),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            children: [
              new TextRun({
                text: "Via de' Barberi SNC — 58100 Grosseto (GR) • Tel. 0564/484821 | Via Meda–Giolitti — 58100 Grosseto • Tel. 0564/484881",
                italics: true,
                size: 15,
                color: '475569'
              })
            ]
          }),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { after: 220 },
            children: [
              new TextRun({
                text: `PEO: ${effectiveEmail} • PEC: ${effectivePEC} • https://isisleopoldo2dilorena.edu.it/`,
                size: 15,
                color: '1D4ED8'
              })
            ]
          }),

          // Titolo Ordine
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { before: 80, after: 180 },
            children: [
              new TextRun({
                text: "Buono d'Ordine",
                bold: true,
                size: 26,
                color: '1E3A8A'
              })
            ]
          }),

          // Metadata + Fornitore
          metaAndSupplierTable,

          new Paragraph({
            text: '',
            spacing: { after: 200 }
          }),

          // Introduzione formale
          new Paragraph({
            spacing: { after: 150 },
            children: [
              new TextRun({
                text: `Con la presente, l'I.S.I.S. "Leopoldo II di Lorena" affida a codesta spettabile Ditta la fornitura ${
                  isCollective ? `complessiva di n. ${order.items.length} articoli` : 'del materiale'
                } indicati nel seguente prospetto economico:`,
                size: 18
              })
            ]
          }),

          // Tabella Articoli
          itemsTable,

          new Paragraph({
            text: '',
            spacing: { after: 140 }
          }),

          // Tabella Totali
          totalsTable,

          ...(order.notes
            ? [
                new Paragraph({
                  spacing: { before: 180, after: 100 },
                  children: [
                    new TextRun({ text: 'Note di Consegna e Affidamento: ', bold: true, size: 17, color: '1E3A8A' }),
                    new TextRun({ text: order.notes, size: 17 })
                  ]
                })
              ]
            : []),

          // Clausole Tracciabilità e Fatturazione Elettronica
          new Paragraph({
            spacing: { before: 180, after: 80 },
            children: [
              new TextRun({
                text: 'CLAUSOLA DI TRACCIABILITÀ (L. 136/2010) E FATTURAZIONE ELETTRONICA:',
                bold: true,
                size: 17,
                color: '1E3A8A'
              })
            ]
          }),
          new Paragraph({
            spacing: { after: 120 },
            children: [
              new TextRun({
                text: `Il fornitore assume gli obblighi di tracciabilità dei flussi finanziari ai sensi dell'art. 3 della L. 136/2010. Le fatture elettroniche dovranno essere intestate a I.S.I.S. "Leopoldo II di Lorena" (P.IVA: ${effectiveCF}) indicando obbligatoriamente il Codice Univoco Ufficio ${effectiveOfficeCode}, il Codice CIG ${order.cigCode} ed il regime di Split Payment (scissione dei pagamenti). Eventuali comunicazioni dovranno essere inviate a ${effectiveEmail} o ${effectivePEC}.`,
                size: 16,
                color: '334155'
              })
            ]
          }),
          new Paragraph({
            spacing: { after: 200 },
            children: [
              new TextRun({ text: 'DOCUMENTO DI TRASPORTO (DDT): ', bold: true, size: 16, color: '334155' }),
              new TextRun({
                text: `La merce dovrà essere accompagnata da regolare DDT riportante il numero d'ordine ${order.orderNumber} ed il CIG ${order.cigCode}.`,
                size: 16,
                color: '334155'
              })
            ]
          }),

          // Firma RUP
          signaturesTable,

          // Riquadro Finale Riepilogo CIG & Codice Univoco per Emissione Fattura Elettronica
          new Paragraph({
            text: '',
            spacing: { after: 180 }
          }),
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            borders: bordersConfig,
            rows: [
              new TableRow({
                children: [
                  new TableCell({
                    width: { size: 100, type: WidthType.PERCENTAGE },
                    shading: { type: ShadingType.CLEAR, fill: 'EFF6FF' },
                    children: [
                      new Paragraph({
                        spacing: { before: 40, after: 60 },
                        children: [
                          new TextRun({
                            text: 'DATI OBBLIGATORI PER EMISSIONE FATTURA ELETTRONICA (SPLIT PAYMENT)',
                            bold: true,
                            size: 18,
                            color: '1E3A8A'
                          })
                        ]
                      }),
                      new Paragraph({
                        spacing: { after: 40 },
                        children: [
                          new TextRun({ text: 'Codice Identificativo Gara (CIG): ', bold: true, size: 18, color: '0F172A' }),
                          new TextRun({
                            text: order.cigCode || 'DA DEFINIRE',
                            bold: true,
                            font: 'Courier New',
                            size: 19,
                            color: '1D4ED8'
                          }),
                          new TextRun({ text: '     •     Codice Univoco Ufficio (CUU): ', bold: true, size: 18, color: '0F172A' }),
                          new TextRun({
                            text: effectiveOfficeCode,
                            bold: true,
                            font: 'Courier New',
                            size: 19,
                            color: '1D4ED8'
                          })
                        ]
                      }),
                      new Paragraph({
                        spacing: { after: 40 },
                        children: [
                          new TextRun({
                            text: `Intestazione: I.S.I.S. "Leopoldo II di Lorena" — P.IVA / C.F.: ${effectiveCF} • Regime IVA: Split Payment (Scissione dei pagamenti art. 17-ter D.P.R. 633/72)`,
                            size: 16,
                            color: '334155'
                          })
                        ]
                      })
                    ]
                  })
                ]
              })
            ]
          })
        ]
      }
    ]
  });

  return await Packer.toBlob(doc);
}

/**
 * Avvia il download diretto del file Word (.docx) del Buono d'Ordine nel browser.
 */
export async function downloadPurchaseOrderWordDocx(
  order: PurchaseOrder,
  schoolYear: string = '2026/27',
  letterhead?: SchoolLetterheadConfig | null
): Promise<void> {
  const blob = await generatePurchaseOrderWordDocx(order, schoolYear, letterhead);
  const sanitizedNum = (order.orderNumber || 'ORDINE').replace(/[\/\\]/g, '-').replace(/[^a-zA-Z0-9_-]/g, '_');
  const sanitizedSupplier = (order.supplierName || 'Fornitore').replace(/[^a-zA-Z0-9]/g, '_').slice(0, 24);
  const filename = `Buono_Ordine_${sanitizedNum}_${sanitizedSupplier}.docx`;

  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
