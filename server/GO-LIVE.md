# Miftari Vision: going live on Hostinger

What to do, in order, to put the server-backed shop on its own domain. The demo on GitHub Pages is a separate build and
stays as it is.

## 1. What the shop must supply first

| Needed | Why |
|---|---|
| The domain name, pointing at the Hostinger plan, with a valid certificate | The package is built for one address |
| Company details: NUI, VAT number, bank name, IBAN | The built-in ones are placeholders and are hidden from visitors until filled in |
| A check of the 155 provisional prices (tag `cmimi-provizor` in CMS → Products) | They were estimated, not read from a price tag |
| Real stock numbers | The built-in ones are placeholders |
| The owner's review of the privacy notice (CMS → Pages → Privatësia) | It names Hostinger and describes what is stored; it is not legal advice |

## 2. Hosting settings

- PHP **8.1 or newer** with `pdo_sqlite`, `mbstring`, `gd` and `fileinfo` switched on
- PHP option `date.timezone = Europe/Belgrade`
- "Force HTTPS" switched on
- `api/.user.ini` in the package asks PHP for the sizes needed to restore a large backup (`post_max_size`, `memory_limit`).
  If the plan ignores that file, set the same values in the PHP options.

## 3. Build the package

```
node scripts/package-hostinger.mjs --site https://www.example.com
```

It writes `release/public_html`, a ZIP of its contents and `SHA256SUMS.txt`. It stops by itself if anything secret or
anything from the demo login would be included.

## 4. Upload

1. Download a backup of what is in `public_html` now, and keep it.
2. Unzip the package **inside** `public_html`. Check that `.htaccess`, `api/.htaccess`, `api/.user.ini` and
   `uploads/.htaccess` arrived; some file managers hide names that start with a dot.
3. Open `https://<domain>/admin`. On first use the server creates the private folder **`miftari-vision-data` beside
   `public_html`** (not inside it). It holds the database. If the host allows nothing outside `public_html`, the server uses
   `public_html/api/storage` instead, which visitors cannot open; never delete that folder in an update.
4. Open `SETUP-CODE.txt` in that folder with the file manager and type the code into the page, with your name, e-mail and a
   password. The file is deleted once the account exists.
5. Choose **"Fillo me katalogun e integruar"** (start with the built-in catalogue).

The shop starts with no sample orders, customers or appointments. **Discounts, codes and campaigns from the demo are
switched off**, except free delivery from 150 €. Turn on only what the shop really offers (CMS → Discounts / Offers). The
sunglasses sale block on the home page is off as well.

The team list keeps its sample names, because the appointment calendar needs people to assign. Replace them under
Settings → Staff.

## 5. Check after the upload

- `https://<domain>/` and `https://www.<domain>/` open, and `http://` redirects to `https://`
- `https://<domain>/api/lib/auth.php` and `https://<domain>/api/permissions.json` are refused
- Response headers of `/` include `Strict-Transport-Security: max-age=31536000`, `Content-Security-Policy`,
  `X-Frame-Options` and `X-Content-Type-Options`
- Place one test order, one appointment and one contact request, see them in the CMS, then cancel or delete them
- Upload a picture under CMS → Files ("Skedarët") and open it
- Download a backup under Settings → Data
- Switch on 2-step sign-in for the owner under "Llogaria ime"

`Strict-Transport-Security` is sent without `includeSubDomains` and without `preload`. Add neither before every subdomain has
been checked and the owner has agreed. The minimum TLS version and the cipher suites are set by the host, not by these
files: test the domain, and if old CBC suites are offered ask Hostinger support to switch them off.

## 6. Search engines

- Add the domain in Google Search Console and submit `https://<domain>/sitemap.xml`
- Set the GitHub Pages demo to `noindex`, so the same shop is not listed twice
- Decide what happens to the old copy at optika.itdks.tech: remove it or redirect it to the new domain

## 7. Everyday running

**Backups.** Settings → Data → "Shkarko" gives one file with the catalogue, orders, requests and appointments. It contains
customers' personal data, so keep it somewhere safe. Pictures uploaded in the CMS are **not** in it: copy the
`public_html/uploads` folder as well. **A restore does not bring back staff accounts or newsletter consents:** the file lists
them for reference, but people keep the sign-ins of the server it is restored on, and on a new server they are invited again.
To keep the consents with their history, copy the whole `miftari-vision-data` folder too. Uploading a new version must never
delete `uploads` or `miftari-vision-data`.

**Owner locked out.** Create an empty file named `RECOVER` in `miftari-vision-data`, open the sign-in page and choose
"Rikthimi i qasjes së pronarit". The code is in `RECOVERY-CODE.txt` in the same folder and lasts one hour. Both files are
removed afterwards, 2-step sign-in is switched off and all devices are signed out.

**New staff.** Settings → Access → "Fto një person" shows a link once. Send it to that person privately.

## 8. Limits to know about

- **The server sends no e-mail.** New orders and requests appear in the CMS; customers see their confirmation on screen.
  Invite and password links are copied by hand.
- **No online card payment.** Cash on delivery and bank transfer only.
- **No customer accounts.** Customers follow an order with its number and their e-mail or phone.
- **Five wrong passwords lock an account for 15 minutes.** Someone who knows a staff e-mail address could cause that on
  purpose. The owner can lift a lock under Settings → Access.
- **"Once per customer" works for codes only.** Automatic discounts apply to every order.
- **One shop, one server.** The database is a single SQLite file, which suits one shop's traffic, not several servers.

## 9. Going back

Restore the previous `public_html` from the backup made in step 4. Browsers that have already seen the
`Strict-Transport-Security` header keep using HTTPS for up to a year, so keep the certificate valid.
