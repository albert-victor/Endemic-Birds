# Source documents (`assets/pages/`)

Word files here are imported into site JSON with:

```bash
npm run import:pages
```

| File pattern | Output |
|--------------|--------|
| `*Guest*Review*` (may also live in `/pages`) | Google reviews on the home page |
| `*Piga*Picha*` / `*Shukrani*` / `*Photograph*` | `content/photographers.json` → About → Photographers |
| `*Travel*Insurance*` | `content/travel-insurance.json` → Terms of service page |