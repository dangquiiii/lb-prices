# LB Price List: paste and save

Every day: open one page, paste the prices, click Save. The website updates itself in 1 to 2 minutes. No files to move and nothing to upload.

## Part 1: One-time setup (about 15 minutes)

Button names on GitHub may be worded slightly differently from below.

1. **GitHub account.** If you don't have one, sign up free at github.com.
2. **Create a repository.** Click the **+** at the top right, then **New repository**.
   - Name: `lb-prices`
   - Choose **Public**
   - Tick **Add a README file**
   - Click **Create repository**
3. **Upload the 4 files.** In your new repository click **Add file**, then **Upload files**.
   - Unzip this package first, open the folder, and drag the 4 files in: `index.html`, `admin.html`, `parser.js`, `data.json`. Drag the files, not the folder.
   - Click **Commit changes**.
4. **Turn on the website.** Click **Settings** (top of the repository), then **Pages** (left menu).
   - Under Build and deployment, set Source to **Deploy from a branch**.
   - Branch: **main**, folder: **/ (root)**, then **Save**.
   - Wait 1 to 2 minutes and refresh. It shows your link: `https://YOURNAME.github.io/lb-prices/`. That is the link for the managers.
5. **Create a token** (the key that lets the update page save for you).
   - Click your profile picture, then **Settings**.
   - At the bottom of the left menu click **Developer settings**, then **Personal access tokens**, then **Fine-grained tokens**, then **Generate new token**.
   - Token name: `LB Prices`. Expiration: choose the longest (1 year).
   - Repository access: **Only select repositories**, then choose `lb-prices`.
   - Under Permissions, open **Repository permissions**, find **Contents**, and set it to **Read and write**.
   - Click **Generate token**. Copy the token (it starts with `github_pat_`). GitHub shows it only once, so keep it somewhere safe.
6. **Connect the update page.** Open `https://YOURNAME.github.io/lb-prices/admin.html`.
   - Open **Settings** on that page. Enter your repository as `YOURNAME/lb-prices` and paste the token.
   - Click **Save settings**, then **Test connection**. It should say "Connected".
7. **Check the managers' link on your phone**, then send it to the WeChat group.

## Part 2: Every day

1. Open your `admin.html` link (save it as a bookmark on your computer and phone).
2. Set the **delivery date**, paste your whole combined list, and click **Read list**.
3. Look over the preview and fix any wrong names or sizes.
4. Click **Save to website**. Wait 1 to 2 minutes, then the site is updated.

To fix a mistake: paste the corrected list again for the same delivery date and save. It replaces that supplier's list for the day. To add only a few lines to a supplier that is already saved, tick **Add to a supplier's existing list**. Use **Delete day** at the bottom if a whole day is wrong.

## Good to know

- **Token:** enter it once on each device you use. It stays on that device only. When it expires (after about a year), make a new token the same way and paste it into Settings.
- **Public:** the website and the repository are public. Anyone with the link can see your prices. The admin page is useless without your token, but don't share the token.
- **History:** the website keeps the latest 60 days. GitHub also keeps every older version of `data.json` if you ever need it.
- **Old Netlify site:** you can ignore it. Don't share its link.
- **If saving fails:** the page shows a message in red. "Token not accepted" means make a new token. "Cannot find repository" means check the name in Settings.
