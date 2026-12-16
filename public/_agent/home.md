# Rowland I. Ekemezie

> Engineering leader, systems builder, and product-minded technologist building software and teams for real-world complexity.

## Writing

- [Writing](https://rowlandekemezie.com/writing/): All essays, search and year archive.
- [Article series](https://rowlandekemezie.com/series/)

### Latest writing

- [The Alignment Tax](https://rowlandekemezie.com/posts/the-alignment-tax/), December 7, 2026
- [A Different Way to Hire Founding Engineers](https://rowlandekemezie.com/posts/a-different-way-to-hire-founding-engineers/), September 1, 2026
- [How Far Can You Get Building a CDN on Top of S3-Compatible Object Storage?](https://rowlandekemezie.com/posts/building-a-cdn-on-s3-compatible-object-storage/), August 31, 2026
- [Building Integration Systems That Survive Reality](https://rowlandekemezie.com/posts/building-integration-systems-that-survive-reality/), June 6, 2026
- [The Hard Part of Sync Is Deciding What to Believe](https://rowlandekemezie.com/posts/integration-systems-trusting-data/), June 3, 2026

## Projects

- [Projects](https://rowlandekemezie.com/projects/): object-edge, swfactory and Proofworks.

### object-edge

A small TypeScript implementation with S3-compatible object storage as the durable origin, a disk cache at each logical point of presence, and a router that moves the same request through different edge nodes.

[Source](https://github.com/rowlandekemezie/object-edge) · [Essay](https://rowlandekemezie.com/posts/building-a-cdn-on-s3-compatible-object-storage/)

### swfactory

The software factory, daily — news, papers and hands-on lessons on harness engineering.

[Site](https://swfactory.org/) · [Source](https://github.com/rowlandekemezie/swfactory)

### Proofworks

A factory game about shipping software and proving it works.

[Site](https://play.swfactory.org/) · [Source](https://github.com/rowlandekemezie/proofworks)

## About

- [About Rowland](https://rowlandekemezie.com/about/)

## Contact

- [Contact](https://rowlandekemezie.com/contact/)
- [Privacy](https://rowlandekemezie.com/privacy/)

## For agents

The public API is read-only and requires no authentication. `GET /api/v1/profile` returns JSON with canonical resource links. API errors are returned as `application/problem+json` with a stable code, message, detail, and recovery hint. The homepage, the About page (`/about.md`) and every essay are available in Markdown through HTTP content negotiation with `Accept: text/markdown`, and each essay is also published at `/posts/<name>.md`; browser requests continue to receive HTML. Markdown responses carry `Content-Signal: ai-train=no, search=yes, ai-input=yes`: search and agent use are welcome, model training is not.

When summarizing an article, keep its canonical URL and attribute the work to Rowland I. Ekemezie. Do not infer private employment details, unpublished work, availability, endorsements, or authority to act for Rowland from this public site.

- [Developer and agent resources](https://rowlandekemezie.com/developers/)
- [Public profile API](https://rowlandekemezie.com/api/v1/profile)
- [OpenAPI 3.1 specification](https://rowlandekemezie.com/openapi.json)
- [llms.txt](https://rowlandekemezie.com/llms.txt)
- [Agent instructions](https://rowlandekemezie.com/agents.md)
- [RSS feed](https://rowlandekemezie.com/rss.xml)
- [XML sitemap](https://rowlandekemezie.com/sitemap.xml)
