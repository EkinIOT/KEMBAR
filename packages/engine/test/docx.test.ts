import { describe, expect, it } from 'vitest';
import JSZip from 'jszip';
import { analyze, extractFile, groupBidders, type PdfJsLike } from '../src';

async function makeDocx(author: string, rsids: string[], paras: string[], rows: string[][]) {
  const z = new JSZip();
  z.file('docProps/core.xml', `<?xml version="1.0"?><cp:coreProperties xmlns:cp="x" xmlns:dc="y" xmlns:dcterms="z"><dc:creator>${author}</dc:creator><cp:lastModifiedBy>${author}</cp:lastModifiedBy><dcterms:created>2026-11-20T02:00:00Z</dcterms:created></cp:coreProperties>`);
  z.file('docProps/app.xml', `<Properties><Application>Microsoft Office Word</Application><AppVersion>16.0000</AppVersion><Company>Kantor &amp; Rekan</Company><Pages>2</Pages></Properties>`);
  z.file('word/settings.xml', `<w:settings><w:rsids>${rsids.map((r) => `<w:rsid w:val="${r}"/>`).join('')}</w:rsids></w:settings>`);
  const p = paras.map((t) => `<w:p><w:r><w:t xml:space="preserve">${t}</w:t></w:r></w:p>`).join('');
  const tbl = `<w:tbl>${rows.map((r) => `<w:tr>${r.map((c) => `<w:tc><w:p><w:r><w:t>${c}</w:t></w:r></w:p></w:tc>`).join('')}</w:tr>`).join('')}</w:tbl>`;
  z.file('word/document.xml', `<w:document><w:body>${p}${tbl}</w:body></w:document>`);
  return z.generateAsync({ type: 'uint8array' });
}

const noPdf = {} as PdfJsLike;

describe('DOCX', () => {
  it('membaca metadata, rsid, paragraf, dan baris tabel', async () => {
    const data = await makeDocx('Agus Santoso', ['00A1B2C3', '00D4E5F6'], ['Metode pelaksanaan pekerjaan.'], [
      ['1', 'Galian tanah biasa', '120,00', 'm3', '85.000', '10.200.000'],
    ]);
    const f = await extractFile({ path: 'PT A/penawaran.docx', data }, noPdf);
    expect(f.meta.author).toBe('Agus Santoso');
    expect(f.meta.company).toBe('Kantor & Rekan');
    expect(f.meta.rsids).toEqual(['00A1B2C3', '00D4E5F6']);
    expect(f.lines).toContain('Galian tanah biasa   120,00   m3   85.000   10.200.000'.replace(/^/, '1   '));
  });

  it('rsid yang sama menjadi bukti metadata kuat', async () => {
    const rs = ['00112233', '00445566', '00778899', '00AABBCC'];
    const rows = [['1', 'Galian tanah biasa', '120,00', 'm3', '85.000', '10.200.000']];
    const a = await makeDocx('Budi', rs, ['Kami sanggup melaksanakan pekerjaan ini dengan baik.'], rows);
    const b = await makeDocx('Dewi', [...rs, '00DDEEFF'], ['Perusahaan kami siap mengerjakan kegiatan tersebut.'], rows);
    const c = await makeDocx('Eko', ['00999999'], ['Penawaran disusun berdasarkan survei lapangan.'], rows);
    const entries = [];
    for (const [path, data] of [['PT A/a.docx', a], ['PT B/b.docx', b], ['PT C/c.docx', c]] as const)
      entries.push({ path, file: await extractFile({ path, data }, noPdf) });
    const res = analyze(groupBidders(entries));
    const ab = res.pairs.find((p) => (p.a === 'b1' && p.b === 'b2'))!;
    expect(ab.meta.matches.some((m) => m.field.includes('rsid'))).toBe(true);
    expect(ab.features.meta).toBeGreaterThan(0.75);
  });
});
