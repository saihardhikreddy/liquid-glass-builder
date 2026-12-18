# Rebuilding the skill's browser bundle

`skill/apple-liquid-glass-builder/assets/liquid-glass-ui/` is built from Liquid Glass UI with these two files.

```sh
git clone --depth 1 https://github.com/bilalgursen/liquid-glass /tmp/kit
mkdir /tmp/b && cd /tmp/b && npm init -y
npm i react@19 react-dom@19 @ui-sdk/core@0.1.0-beta.13 @ui-sdk/react@0.1.0-beta.13 esbuild tailwindcss@4 @tailwindcss/cli@4
cp -r /tmp/kit/src/components/liquid-glass src-lg
cp <repo>/tools/skill-bundle/entry.ts <repo>/tools/skill-bundle/lgui.css .
npx esbuild entry.ts --bundle --format=esm --minify --legal-comments=eof --jsx=automatic --target=es2022 \
  --define:process.env.NODE_ENV='"production"' --outfile=liquid-glass-ui.js
npx @tailwindcss/cli -i lgui.css -o liquid-glass-ui.css --minify
```

Then copy both outputs (with the credit line on top), `src-lg/` to `assets/react/liquid-glass/`, the kit's `skills/liquid-glass/references/*.md` to `references/`, and `lib/liquid-glass.js` to `assets/lib/`, and rebuild the zip from `skill/`:
`cd skill && rm apple-liquid-glass-builder.zip && zip -rq -X apple-liquid-glass-builder.zip apple-liquid-glass-builder`.
