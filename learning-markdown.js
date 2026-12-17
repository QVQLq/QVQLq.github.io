// Render the supported Markdown subset to DOM nodes. Source HTML is always text.
function renderLearningMarkdown(markdown) {
  const output = document.createDocumentFragment();
  const lines = (markdown || "").replace(/\r\n?/g, "\n").split("\n");
  const fence = /^ {0,3}(`{3,}|~{3,})(.*)$/;
  const heading = /^ {0,3}(#{1,6})[ \t]+(.+)$/;
  const quote = /^ {0,3}>[ \t]?/;
  const list = /^ {0,3}([-+*]|\d+[.)])[ \t]+(.+)$/;
  const tableCells = (line) => line.trim().replace(/^\||(?<!\\)\|$/g, "").split(/(?<!\\)\|/)
    .map((cell) => cell.trim().replace(/\\\|/g, "|"));
  const isTable = (index) => {
    const header = lines[index];
    const divider = lines[index + 1];
    return header?.includes("|") && Boolean(divider) &&
      tableCells(header).length === tableCells(divider).length &&
      tableCells(divider).every((cell) => /^:?-{3,}:?$/.test(cell));
  };

  function appendText(parent, text) {
    const inline = /(`([^`\n]+)`)|\[([^\]\n]+)\]\(([^\s)]+)\)|\*\*([^*\n]+)\*\*|\*([^*\n]+)\*/g;
    let cursor = 0;
    for (const match of text.matchAll(inline)) {
      parent.append(text.slice(cursor, match.index));
      const [, , code, label, href, strong, emphasis] = match;
      if (href) {
        let url;
        try {
          url = new URL(href, location.href);
        } catch {
          // Invalid URLs are displayed as text.
        }
        if (url && (["http:", "https:"].includes(url.protocol) || href.startsWith("#note/"))) {
          const link = document.createElement("a");
          link.href = url.href;
          link.textContent = label;
          parent.append(link);
        } else {
          parent.append(label);
        }
      } else {
        const element = document.createElement(code ? "code" : strong ? "strong" : "em");
        element.textContent = code ?? strong ?? emphasis;
        parent.append(element);
      }
      cursor = match.index + match[0].length;
    }
    parent.append(text.slice(cursor));
  }

  function textBlock(tag, text) {
    const element = document.createElement(tag);
    appendText(element, text);
    return element;
  }

  function appendTableRow(section, cells, tag) {
    const row = section.insertRow();
    for (const cell of cells) {
      const element = textBlock(tag, cell);
      if (tag === "th") element.scope = "col";
      row.append(element);
    }
  }

  for (let i = 0; i < lines.length;) {
    const line = lines[i];
    const opening = line.match(fence);
    const title = line.match(heading);
    const firstItem = line.match(list);
    if (!line.trim()) {
      i++;
    } else if (opening) {
      const marker = opening[1];
      const closing = new RegExp(`^ {0,3}${marker[0]}{${marker.length},}\\s*$`);
      const codeLines = [];
      i++;
      while (i < lines.length && !closing.test(lines[i])) codeLines.push(lines[i++]);
      if (i < lines.length) i++;
      const pre = document.createElement("pre");
      const code = document.createElement("code");
      code.textContent = codeLines.join("\n");
      pre.append(code);
      output.append(pre);
    } else if (title) {
      output.append(textBlock(`h${Math.min(6, title[1].length + 2)}`, title[2].replace(/\s+#+\s*$/, "")));
      i++;
    } else if (quote.test(line)) {
      const content = [];
      while (i < lines.length && quote.test(lines[i])) content.push(lines[i++].replace(quote, ""));
      const block = document.createElement("blockquote");
      block.append(textBlock("p", content.join("\n")));
      output.append(block);
    } else if (firstItem) {
      const ordered = /^\d/.test(firstItem[1]);
      const element = document.createElement(ordered ? "ol" : "ul");
      if (ordered) element.start = parseInt(firstItem[1], 10);
      while (i < lines.length) {
        const item = lines[i].match(list);
        if (!item || /^\d/.test(item[1]) !== ordered) break;
        element.append(textBlock("li", item[2]));
        i++;
      }
      output.append(element);
    } else if (isTable(i)) {
      const wrapper = document.createElement("div");
      wrapper.className = "learning-table";
      const table = document.createElement("table");
      const columns = tableCells(line);
      appendTableRow(table.createTHead(), columns, "th");
      const body = table.createTBody();
      i += 2;
      while (i < lines.length && lines[i].includes("|") && !fence.test(lines[i])) {
        const cells = tableCells(lines[i++]);
        appendTableRow(body, columns.map((_, index) => cells[index] || ""), "td");
      }
      wrapper.append(table);
      output.append(wrapper);
    } else {
      const paragraph = [line.trim()];
      i++;
      while (i < lines.length && lines[i].trim() && !fence.test(lines[i]) &&
        !heading.test(lines[i]) && !quote.test(lines[i]) && !list.test(lines[i]) && !isTable(i)) {
        paragraph.push(lines[i++].trim());
      }
      output.append(textBlock("p", paragraph.join(" ")));
    }
  }
  return output;
}
