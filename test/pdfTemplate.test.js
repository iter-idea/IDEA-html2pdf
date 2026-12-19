'use strict';

// Test suite for how PDF_DEFAULT_TEMPLATE and its helpers, in src/html2pdf.ts, print the values of `_data` and the
// texts of a template (PDFTemplate standard of idea-toolbox).
// Plain CommonJS so it is neither linted (eslint targets *.ts) nor compiled by tsc.
// Run it with `npm test`, which compiles to dist/ first, then runs `node --test`.

const test = require('node:test');
const assert = require('node:assert/strict');
const { Languages, PDFTemplateSection, PDFTemplateSectionTypes } = require('idea-toolbox');

const { HTML2PDF, PDF_DEFAULT_TEMPLATE } = require('../dist/index.js');

const languages = new Languages({ default: 'en', available: ['en'] });
const html2pdf = new HTML2PDF({ language: 'en', languages });
// as the projects do, the template is also the one of the inner sections
html2pdf.handlebarsRegisterHelpersForPDFTemplate(PDF_DEFAULT_TEMPLATE);
const pdfTemplate = html2pdf.handlebarsCompile(PDF_DEFAULT_TEMPLATE, { compat: true });

const field = code => ({ label: { en: 'Label' }, code });
const content = text => ({ content: { en: text } });
const row = (...columns) => new PDFTemplateSection({ type: PDFTemplateSectionTypes.ROW, columns }, languages);
const header = title =>
  new PDFTemplateSection({ type: PDFTemplateSectionTypes.HEADER, title: { en: title } }, languages);
const repeatedInnerSection = (context, innerTemplate) =>
  new PDFTemplateSection({ type: PDFTemplateSectionTypes.REPEATED_INNER_SECTION, context, innerTemplate }, languages);

// the body only, without the style and the font of the head
const print = (template, data) => {
  const html = pdfTemplate({ _template: template, _data: data });
  return html.slice(html.indexOf('<div class="pdfTemplate">'));
};

const SCRIPT = '<script>alert(1)</script>';
const SCRIPT_AS_TEXT = '&lt;script&gt;alert(1)&lt;/script&gt;';

test('PDF template: a value of a field comes out as text, in an inner section too', () => {
  const html = print(
    [row(field('@notes')), row(field('@code')), repeatedInnerSection('_expenses', [row(field('@type'))])],
    {
      '@notes': `${SCRIPT} and <img src=x onerror=alert(1)>`,
      '@code': 'a <code> <img src=x onerror=alert(1) b',
      _expenses: [{ '@type': SCRIPT }]
    }
  );
  assert.ok(html.includes(`${SCRIPT_AS_TEXT} and &lt;img src=x onerror=alert(1)&gt;`), html);
  assert.ok(html.includes('a &lt;code&gt; &lt;img src=x onerror=alert(1) b'), html);
  assert.equal(html.split(SCRIPT_AS_TEXT).length - 1, 2, html);
  assert.doesNotMatch(html, /<(script|img|code)[\s>]/);
});

test("PDF template: the alt of a value's image can't leave its attribute, in a field and in a text", () => {
  const html = print([row(field('@notes')), row(content('@notes'))], { '@notes': '![x" onerror="alert(1)](x)' });
  assert.equal(html.split('<img src="x" alt="x&quot; onerror=&quot;alert(1)">').length - 1, 2, html);
});

test('PDF template: a value that a project already escaped comes out escaped once', () => {
  const html = print([row(field('@name')), row(content('Name: @name'))], { '@name': '&lt;b&gt;Bob' });
  assert.equal(html.split('&lt;b&gt;Bob').length - 1, 2, html);
  assert.doesNotMatch(html, /&amp;lt;/);
});

test('PDF template: an empty field keeps its line', () => {
  const html = print([row(field('@notes'))], {});
  assert.match(html, /<\/span>\s*<br>\s*<\/td>/);
});

test("PDF template: a value in the text of a field or of a title comes out as text, the admin's HTML stays HTML", () => {
  const html = print(
    [
      header('Report of **@name**'),
      row(content('Average daily cost\n\n<small>*@total over @days days*</small>')),
      row(content('<span title="@name">@days</span>'))
    ],
    { '@name': 'x" onmouseover="alert(1)', '@total': SCRIPT, '@days': '<b>3</b>' }
  );
  assert.ok(html.includes('Report of <strong>x&quot; onmouseover=&quot;alert(1)</strong>'), html);
  assert.ok(html.includes(`<small><em>${SCRIPT_AS_TEXT} over &lt;b&gt;3&lt;/b&gt; days</em></small>`), html);
  assert.ok(html.includes('<span title="x&quot; onmouseover=&quot;alert(1)">&lt;b&gt;3&lt;/b&gt;</span>'), html);
  assert.doesNotMatch(html, /<(script|b)[\s>]/);
});

test('PDF template: a value in the text of a field keeps its $', () => {
  const html = print([row(content('Price: @price'))], { '@price': "5 $' $& $`" });
  assert.ok(html.includes('Price: 5 $&#39; $&amp; $`'), html);
});

test('PDF template: the markdown of a value and of a template is converted as before', () => {
  const notes = '**bold** and _italic_\n- first\n- second';
  const html = print([row(field('@notes')), row(content('Notes of the **day**:\n\n@notes'))], { '@notes': notes });
  assert.ok(html.includes('<p>Notes of the <strong>day</strong>:</p>'), html);
  for (const converted of ['<strong>bold</strong> and <em>italic</em>', '<ul>\n<li>first</li>\n<li>second</li>\n</ul>'])
    assert.equal(html.split(converted).length - 1, 2, `${JSON.stringify(converted)} in ${html}`);
});

test('mdToHTML: with escapeHtml=true the HTML of a markdown comes out as text, without it the HTML stays HTML', () => {
  const md = '<small>**x**</small>';
  const html = html2pdf.handlebarsCompile('{{mdToHTML md}}|{{mdToHTML md escapeHtml=true}}')({ md });
  assert.equal(
    html,
    '<p><small><strong>x</strong></small></p>\n|<p>&lt;small&gt;<strong>x</strong>&lt;/small&gt;</p>\n'
  );
});
