import renderMath from "katex";

export function AnswerText({ text }: { text: string }) {
  const blocks = text.split(/(\$\$[\s\S]*?\$\$)/);
  return <div className="answer-text">{blocks.map((block, index) => {
    if (block.startsWith("$$")) return <div className="formula-scroll" tabIndex={0} key={index}><Formula source={block.slice(2, -2)} display /></div>;
    return block.trim().split(/\n\s*\n/).filter(Boolean).map((paragraph, part) => <p key={index + "-" + part}>{
      paragraph.split(/(\$[^\n$]+\$)/).map((piece, i) => piece.startsWith("$") && piece.endsWith("$")
        ? <Formula key={i} source={piece.slice(1, -1)} /> : piece)
    }</p>);
  })}</div>;
}

function Formula({ source, display = false }: { source: string; display?: boolean }) {
  const html = renderMath.renderToString(source, { displayMode: display, throwOnError: false, trust: false, strict: "ignore", output: "htmlAndMathml" });
  return <span dangerouslySetInnerHTML={{ __html: html }} />;
}
