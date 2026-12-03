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
  HeadingLevel,
  ShadingType
} from 'docx';
import { QuoteRequestData } from '../types';

/**
 * Genera il file Word (.docx) della Richiesta di Preventivo per Fornitori
 * per l'I.S.I.S. "Leopoldo II di Lorena" di Grosseto.
 */
export async function generateQuoteRequestWordDocument(data: QuoteRequestData): Promise<Blob> {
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

  // Header Table Row
  const headerRow = new TableRow({
    tableHeader: true,
    children: [
      new TableCell({
        width: { size: 6, type: WidthType.PERCENTAGE },
        shading: { type: ShadingType.CLEAR, fill: '1E3A8A' },
        children: [
          new Paragraph({
            alignment: AlignmentType.CENTER,
            children: [new TextRun({ text: 'N.', bold: true, color: 'FFFFFF', size: 18 })]
          })
        ]
      }),
      new TableCell({
        width: { size: 12, type: WidthType.PERCENTAGE },
        shading: { type: ShadingType.CLEAR, fill: '1E3A8A' },
        children: [
          new Paragraph({
            alignment: AlignmentType.CENTER,
            children: [new TextRun({ text: 'Codice Rif.', bold: true, color: 'FFFFFF', size: 18 })]
          })
        ]
      }),
      new TableCell({
        width: { size: 36, type: WidthType.PERCENTAGE },
        shading: { type: ShadingType.CLEAR, fill: '1E3A8A' },
        children: [
          new Paragraph({
            alignment: AlignmentType.LEFT,
            children: [new TextRun({ text: 'Descrizione Bene / Materiale Richiesto', bold: true, color: 'FFFFFF', size: 18 })]
          })
        ]
      }),
      new TableCell({
        width: { size: 22, type: WidthType.PERCENTAGE },
        shading: { type: ShadingType.CLEAR, fill: '1E3A8A' },
        children: [
          new Paragraph({
            alignment: AlignmentType.LEFT,
            children: [new TextRun({ text: 'Plesso / Destinazione', bold: true, color: 'FFFFFF', size: 18 })]
          })
        ]
      }),
      new TableCell({
        width: { size: 12, type: WidthType.PERCENTAGE },
        shading: { type: ShadingType.CLEAR, fill: '1E3A8A' },
        children: [
          new Paragraph({
            alignment: AlignmentType.CENTER,
            children: [new TextRun({ text: 'Quantità & U.M.', bold: true, color: 'FFFFFF', size: 18 })]
          })
        ]
      }),
      new TableCell({
        width: { size: 12, type: WidthType.PERCENTAGE },
        shading: { type: ShadingType.CLEAR, fill: '1E3A8A' },
        children: [
          new Paragraph({
            alignment: AlignmentType.RIGHT,
            children: [new TextRun({ text: 'Prezzo Unit. (€)*', bold: true, color: 'FFFFFF', size: 18 })]
          })
        ]
      })
    ]
  });

  // Table Body Rows
  const bodyRows = data.items.map((item, index) => {
    const isEven = index % 2 === 1;
    const bgShading = isEven ? 'F8FAFC' : 'FFFFFF';

    return new TableRow({
      children: [
        new TableCell({
          width: { size: 6, type: WidthType.PERCENTAGE },
          shading: { type: ShadingType.CLEAR, fill: bgShading },
          children: [
            new Paragraph({
              alignment: AlignmentType.CENTER,
              children: [new TextRun({ text: String(index + 1), bold: true, size: 18 })]
            })
          ]
        }),
        new TableCell({
          width: { size: 12, type: WidthType.PERCENTAGE },
          shading: { type: ShadingType.CLEAR, fill: bgShading },
          children: [
            new Paragraph({
              alignment: AlignmentType.CENTER,
              children: [new TextRun({ text: item.itemCode, font: 'Courier New', size: 17 })]
            })
          ]
        }),
        new TableCell({
          width: { size: 36, type: WidthType.PERCENTAGE },
          shading: { type: ShadingType.CLEAR, fill: bgShading },
          children: [
            new Paragraph({
              children: [
                new TextRun({ text: item.itemName, bold: true, size: 19 }),
                ...(item.notes || item.reason
                  ? [
                      new TextRun({ text: '\nSpecifiche/Causale: ', italics: true, size: 16, color: '475569' }),
                      new TextRun({ text: (item.notes || item.reason || '').trim(), italics: true, size: 16, color: '475569' })
                    ]
                  : [])
              ]
            })
          ]
        }),
        new TableCell({
          width: { size: 22, type: WidthType.PERCENTAGE },
          shading: { type: ShadingType.CLEAR, fill: bgShading },
          children: [
            new Paragraph({
              children: [
                new TextRun({ text: item.targetBuilding, bold: true, size: 18, color: '0F172A' })
              ]
            })
          ]
        }),
        new TableCell({
          width: { size: 12, type: WidthType.PERCENTAGE },
          shading: { type: ShadingType.CLEAR, fill: bgShading },
          children: [
            new Paragraph({
              alignment: AlignmentType.CENTER,
              children: [
                new TextRun({ text: `${item.requestedQty} `, bold: true, size: 19 }),
                new TextRun({ text: item.unit, size: 17, color: '334155' })
              ]
            })
          ]
        }),
        new TableCell({
          width: { size: 12, type: WidthType.PERCENTAGE },
          shading: { type: ShadingType.CLEAR, fill: bgShading },
          children: [
            new Paragraph({
              alignment: AlignmentType.RIGHT,
              children: [
                new TextRun({ text: '€ ..................', color: '94A3B8', size: 17 })
              ]
            })
          ]
        })
      ]
    });
  });

  // Table of Items
  const itemsTable = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    borders: bordersConfig,
    rows: [headerRow, ...bodyRows]
  });

  // Supplier Box Table
  const recipientTable = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    borders: {
      top: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
      bottom: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
      left: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
      right: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
      insideHorizontal: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
      insideVertical: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' }
    },
    rows: [
      new TableRow({
        children: [
          new TableCell({
            width: { size: 50, type: WidthType.PERCENTAGE },
            children: [
              new Paragraph({
                children: [
                  new TextRun({ text: 'Riferimento Protocollo: ', bold: true, size: 19 }),
                  new TextRun({ text: data.protocolNumber, bold: true, color: '1E3A8A', size: 19 })
                ]
              }),
              new Paragraph({
                children: [
                  new TextRun({ text: 'Data: ', bold: true, size: 18 }),
                  new TextRun({ text: data.date, size: 18 })
                ]
              }),
              new Paragraph({
                children: [
                  new TextRun({ text: 'Ufficio Competente: ', bold: true, size: 18 }),
                  new TextRun({ text: 'Ufficio Acquisti & MePA', size: 18 })
                ]
              })
            ]
          }),
          new TableCell({
            width: { size: 50, type: WidthType.PERCENTAGE },
            shading: { type: ShadingType.CLEAR, fill: 'F1F5F9' },
            children: [
              new Paragraph({
                children: [
                  new TextRun({ text: 'Spett.le Ditta / Fornitore:', italics: true, bold: true, size: 18, color: '475569' })
                ]
              }),
              new Paragraph({
                children: [
                  new TextRun({ text: data.supplierName || 'Ditta Fornitrice', bold: true, size: 20, color: '0F172A' })
                ]
              }),
              ...(data.supplierAddress
                ? [
                    new Paragraph({
                      children: [new TextRun({ text: data.supplierAddress, size: 18 })]
                    })
                  ]
                : []),
              ...(data.supplierPiva
                ? [
                    new Paragraph({
                      children: [
                        new TextRun({ text: 'P.IVA / C.F.: ', bold: true, size: 18 }),
                        new TextRun({ text: data.supplierPiva, size: 18 })
                      ]
                    })
                  ]
                : []),
              ...(data.supplierEmail
                ? [
                    new Paragraph({
                      children: [
                        new TextRun({ text: 'PEC / Email: ', bold: true, size: 18 }),
                        new TextRun({ text: data.supplierEmail, size: 18, color: '1D4ED8' })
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

  // Single Signature: Il Responsabile Unico del Progetto (R.U.P.) Prof. Claudio Simoni
  const signaturesTable = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    borders: {
      top: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
      bottom: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
      left: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
      right: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
      insideHorizontal: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
      insideVertical: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' }
    },
    rows: [
      new TableRow({
        children: [
          new TableCell({
            width: { size: 45, type: WidthType.PERCENTAGE },
            children: [
              new Paragraph({ text: '' })
            ]
          }),
          new TableCell({
            width: { size: 55, type: WidthType.PERCENTAGE },
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [
                  new TextRun({ text: 'Il Responsabile Unico del Progetto (R.U.P.)', bold: true, size: 19, color: '1E3A8A' })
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
                  new TextRun({ text: '(Dirigente Scolastico / R.U.P.)', italics: true, size: 16, color: '475569' })
                ]
              }),
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [
                  new TextRun({ text: '\n\n_________________________________________', color: '94A3B8', size: 16 })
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
              top: 1000,
              bottom: 1000,
              left: 1100,
              right: 1100
            }
          }
        },
        children: [
          // Header Ministero & Scuola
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
                size: 19,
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
                text: "Via de' Barberi SNC — 58100 Grosseto (GR) • P.IVA: 00224160531 • Cod. Mecc.: GRIS00600C",
                italics: true,
                size: 16,
                color: '475569'
              })
            ]
          }),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            children: [
              new TextRun({
                text: 'Tel. 0564/484821 • PEO: gris00600c@istruzione.it • PEC: gris00600c@pec.istruzione.it • Codice Univoco Ufficio: UFT7MY',
                size: 15,
                color: '64748B'
              })
            ]
          }),
          new Paragraph({
            text: '',
            spacing: { after: 200 }
          }),

          // Recipient & Metadata Table
          recipientTable,

          new Paragraph({
            text: '',
            spacing: { after: 250 }
          }),

          // Oggetto
          new Paragraph({
            spacing: { before: 100, after: 150 },
            children: [
              new TextRun({ text: 'OGGETTO: ', bold: true, size: 21, color: '1E3A8A' }),
              new TextRun({ text: data.subject, bold: true, size: 21, color: '0F172A' })
            ]
          }),

          // Body text
          new Paragraph({
            spacing: { after: 180 },
            children: [
              new TextRun({
                text: "Con la presente, codesta Istituzione Scolastica richiede a codesta spettabile Ditta la formulazione della migliore offerta economica e preventivo per la fornitura dei beni e materiali sottoindicati, necessari per il funzionamento didattico, organizzativo e laboratoriale dei plessi d'Istituto:",
                size: 19
              })
            ]
          }),

          // Tabella Articoli
          itemsTable,

          new Paragraph({
            spacing: { before: 100, after: 150 },
            children: [
              new TextRun({
                text: "* I prezzi unitari dovranno intendersi al netto di IVA. Indicare l'aliquota IVA applicabile e l'importo totale della fornitura comprensivo di trasporto.",
                italics: true,
                size: 16,
                color: '64748B'
              })
            ]
          }),

          // Clausole Amministrative
          new Paragraph({
            heading: HeadingLevel.HEADING_3,
            spacing: { before: 200, after: 100 },
            children: [
              new TextRun({
                text: 'CONDIZIONI E MODALITÀ DI PRESENTAZIONE DEL PREVENTIVO:',
                bold: true,
                size: 19,
                color: '1E3A8A'
              })
            ]
          }),
          new Paragraph({
            bullet: { level: 0 },
            spacing: { after: 80 },
            children: [
              new TextRun({ text: 'Termine presentazione offerta: ', bold: true, size: 18 }),
              new TextRun({
                text: `Il preventivo dovrà pervenire entro e non oltre il giorno ${data.deadlineDate} alle ore 12:00 a mezzo PEC/Email all'indirizzo istituzionale sopra riportato.`,
                size: 18
              })
            ]
          }),
          new Paragraph({
            bullet: { level: 0 },
            spacing: { after: 80 },
            children: [
              new TextRun({ text: 'Consegna dei beni: ', bold: true, size: 18 }),
              new TextRun({
                text: 'La consegna dovrà essere effettuata franco destino presso i singoli plessi/laboratori scolastici indicati nel prospetto, comprensiva di imballo, scarico al piano e consegna integra.',
                size: 18
              })
            ]
          }),
          new Paragraph({
            bullet: { level: 0 },
            spacing: { after: 80 },
            children: [
              new TextRun({ text: 'Tracciabilità dei flussi finanziari (L. 136/2010): ', bold: true, size: 18 }),
              new TextRun({
                text: "La Ditta fornitrice assume tutti gli obblighi di tracciabilità dei flussi finanziari previsti dall'art. 3 della Legge 13 agosto 2010 n. 136. Il pagamento avverrà tramite bonifico bancario/postale su conto dedicato.",
                size: 18
              })
            ]
          }),
          new Paragraph({
            bullet: { level: 0 },
            spacing: { after: 80 },
            children: [
              new TextRun({ text: 'Fatturazione elettronica e CIG: ', bold: true, size: 18 }),
              new TextRun({
                text: "In caso di affidamento e successivo Buono d'Ordine, la fattura elettronica dovrà indicare il Codice Univoco Ufficio UFT7MY (P.IVA 00224160531) e il Codice Identificativo Gara (CIG). Si applica il meccanismo dello Split Payment (scissione dei pagamenti).",
                size: 18
              })
            ]
          }),
          new Paragraph({
            bullet: { level: 0 },
            spacing: { after: 80 },
            children: [
              new TextRun({ text: 'Validità della proposta economica: ', bold: true, size: 18 }),
              new TextRun({
                text: "L'offerta formulata dovrà avere validità non inferiore a 60 (sessanta) giorni solari dalla data di ricezione.",
                size: 18
              })
            ]
          }),
          new Paragraph({
            bullet: { level: 0 },
            spacing: { after: 150 },
            children: [
              new TextRun({ text: 'Natura della presente richiesta: ', bold: true, size: 18 }),
              new TextRun({
                text: "La presente richiesta ha scopo meramente esplorativo e non costituisce proposta contrattuale né obbligazione per l'Istituzione Scolastica, che si riserva la facoltà di procedere all'affidamento anche parziale o di non darvi corso per motivi di opportunità o bilancio.",
                size: 18
              })
            ]
          }),

          ...(data.schoolNotes
            ? [
                new Paragraph({
                  spacing: { before: 100, after: 150 },
                  children: [
                    new TextRun({ text: 'Note Particolari: ', bold: true, size: 18 }),
                    new TextRun({ text: data.schoolNotes, size: 18 })
                  ]
                })
              ]
            : []),

          new Paragraph({
            text: '',
            spacing: { after: 300 }
          }),

          // Firme
          signaturesTable
        ]
      }
    ]
  });

  return await Packer.toBlob(doc);
}

/**
 * Avvia il download del file Word (.docx) direttamente nel browser.
 */
export async function downloadQuoteRequestWordDocument(data: QuoteRequestData): Promise<void> {
  const blob = await generateQuoteRequestWordDocument(data);
  const cleanProt = (data.protocolNumber || 'PREVENTIVO')
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .replace(/_+/g, '_');
  const filename = `Richiesta_Preventivo_${cleanProt}.docx`;

  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
