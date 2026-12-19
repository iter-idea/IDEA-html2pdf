# IDEA HTML -> PDF

IDEA helper for generating a PDF from HTML contents.
See also AWS Lambda gist: https://gist.github.com/uatisdeproblem/c4204778ed983f99bbbc18758ac1aed0

## Installation

`npm i idea-html2pdf`

## Usage example

```
import { HTML2PDF } from 'idea-html2pdf';
```

## The values typed by users

`PDF_DEFAULT_TEMPLATE` prints the values of `_data` as text. The HTML a user typed comes out as written, while their
markdown (emphasis, lists, links) is still converted. The texts of a template, such as a field's content or a section's
title, keep their HTML, since an admin writes them. A project with a template of its own does the same with:

- `{{mdToHTML value escapeHtml=true}}` for a value alone;
- `{{mdToHTML (substituteVars _data text)}}` for a text of the template with variables, since `substituteVars` already
  turns their values into text. Print its result with `mdToHTML` or `{{{ }}}`, since `{{ }}` would escape the values
  again and show their entities.

Inside a text of the template a value is escaped before the markdown reads it, so a few of its constructs come out
differently than in a field. Its code shows the entities of `<` and of the quotes, a link written as `<https://...>` or
with a title doesn't become a link, and a URL followed by a quote takes the quote in. A variable inside an HTML
attribute that the admin writes goes between quotes, as in `<span title="@name">`, since without them a value can add
attributes of its own.

## Documentation

Documentation generated with TypeDoc: [link](https://uatisdeproblem.github.io/IDEA-html2pdf).

## Important when updating the targeted Node.js version

[Follow this guide](https://app.notion.com/p/iter-idea/IDEA-html2pdf-feature-explanation-and-AWS-Lambda-layer-creation-24245eea580780769f17c915bbea8c81?v=e6daf6610a0a44d7a99f64276578ba18&source=copy_link), since it will probably break without a specific intervention.

## Notes

The AWS SDK's (v3) packages are already pre-installed in every Lambda Function; therefore, they are `peerDependencies`.
