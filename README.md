# hibana

A fast file index for your Dropbox, deployed on Vercel. Based on
[onedrive-vercel-index](https://github.com/spencerwooo/onedrive-vercel-index) by
[Spencer Woo](https://github.com/spencerwooo).

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https://github.com/angr6908/hibana&project-name=hibana&repository-name=hibana)

## Vercel deployment

1. Create a Dropbox app at <https://www.dropbox.com/developers/apps> with scoped access, and enable the
   `files.metadata.read` and `files.content.read` permissions.
2. Get a refresh token. Open this URL with your app key, approve, and copy the code Dropbox shows:
   ```
   https://www.dropbox.com/oauth2/authorize?client_id=YOUR_APP_KEY&response_type=code&token_access_type=offline
   ```
   Then exchange the code once:
   ```sh
   curl https://api.dropboxapi.com/oauth2/token -d code=YOUR_CODE -d grant_type=authorization_code -u YOUR_APP_KEY:YOUR_APP_SECRET
   ```
3. Import this repository into Vercel and add the environment variables below, using the `refresh_token`
   from the response.
   ```dotenv
   DROPBOX_APP_KEY="YOUR_APP_KEY"
   DROPBOX_APP_SECRET="YOUR_APP_SECRET"
   DROPBOX_REFRESH_TOKEN="YOUR_REFRESH_TOKEN"
   ```
4. Deploy.

## Environment variables (optional)

```dotenv
BASE_DIRECTORY="/"
PROTECTED_ROUTES="[]"
CACHE_CONTROL_HEADER="max-age=0, s-maxage=60, stale-while-revalidate"
SITE_ICON="/icons/128.png"
SITE_TITLE="hibana"
SITE_FOOTER=""
SITE_EMAIL=""
SITE_LINKS="[]"
MAX_ITEMS="100"
ALLOW_CRAWLERS="false"
DATETIME_FORMAT="YYYY-MM-DD HH:mm:ss"
GOOGLE_FONT_SANS=""
GOOGLE_FONT_MONO=""
GOOGLE_FONT_LINKS="[]"
```

- `BASE_DIRECTORY`: the Dropbox folder to serve, e.g. `/Public`.
- `PROTECTED_ROUTES`: folders that need a password, e.g. `["/Private"]`. Put the password in a file named
  `.password` inside each one.
- `GOOGLE_FONT_SANS`, `GOOGLE_FONT_MONO`, `GOOGLE_FONT_LINKS`: leave them empty for the built-in Inter and Fira Mono,
  which the site serves itself, so pages never wait on Google. To use other Google fonts, name them and give their
  stylesheet link, e.g. `GOOGLE_FONT_SANS="Roboto"` and `GOOGLE_FONT_LINKS='["https://fonts.googleapis.com/css2?family=Roboto&display=swap"]'`.
- `SITE_FOOTER`: custom footer HTML. Leave it empty for the default "Powered by hibana.", which is translated.
- `MAX_ITEMS`: the most search results to return.
- `ALLOW_CRAWLERS`: crawlers and bots are blocked by default; set `"true"` to let them in.

## License

This repository is distributed under the MIT License. It builds on
[onedrive-vercel-index](https://github.com/spencerwooo/onedrive-vercel-index), © 2021 Spencer Woo.
