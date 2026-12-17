import type { PairResult } from '@kembar/engine/core';

/** Potongan kalimat di sekitar kata pertama yang cocok. */
function context(text: string, word: string): string | null {
  const flat = text.replace(/\s+/g, ' ');
  const re = new RegExp(`[^.]{0,80}\\b${word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b[^.]{0,80}`, 'i');
  const m = re.exec(flat);
  return m ? m[0].trim() : null;
}

function Hl({ text, word }: { text: string; word: string }) {
  const i = text.toLowerCase().indexOf(word.toLowerCase());
  if (i < 0) return <>{text}</>;
  return (
    <>
      {text.slice(0, i)}
      <mark>{text.slice(i, i + word.length)}</mark>
      {text.slice(i + word.length)}
    </>
  );
}

export function TypoEvidenceView({ pair, nameA, nameB, textA, textB }: { pair: PairResult; nameA: string; nameB: string; textA: string; textB: string }) {
  const typos = pair.typo.typos;
  return (
    <>
      <details className="more"><summary>Kenapa ini dihitung?</summary><p className="explain">
        Salah ketik yang sama persis jarang terjadi kebetulan. Yang dihitung hanya kata yang berjarak satu huruf dari kata yang umum,
        muncul di kedua dokumen ini, dan tidak muncul di dokumen penawar lain mana pun.
      </p></details>
      {typos.length === 0 ? (
        <p className="empty-evidence">Tidak ada salah ketik yang sama di kedua dokumen.</p>
      ) : (
        <div className="typo-list">
          {typos.map((t) => {
            const ca = context(textA, t.word);
            const cb = context(textB, t.word);
            return (
              <div className="typo-item" key={t.word}>
                <div className="typo-word">
                  {t.word}
                  <s>seharusnya “{t.likely}”</s>
                </div>
                <div className="ctx">
                  <b>{nameA}</b>
                  {ca ? <Hl text={ca} word={t.word} /> : '...'}
                </div>
                <div className="ctx">
                  <b>{nameB}</b>
                  {cb ? <Hl text={cb} word={t.word} /> : '...'}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </>
  );
}
