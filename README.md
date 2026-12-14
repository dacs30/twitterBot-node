# twitterBot-node

Simple Twitter/X bot: it listens for tweets mentioning `@<YOUR USER>` and, when a tweet is a reply to
`<YOUR USER>`, answers with "hey there! This is my bot. The real me will reply to you soon!".

Set `SCREEN_NAME` in `app.js` to your username (without the `@`).

## Setup

Requires Node.js 18+ (uses [`twitter-api-v2`](https://github.com/PLhery/node-twitter-api-v2)).

```sh
npm install
```

Create a `config.js` (git-ignored) next to `app.js`:

```js
module.exports = {
  consumer_key: '...',        // API key        -> twitter-api-v2 appKey
  consumer_secret: '...',     // API key secret -> appSecret
  access_token: '...',        // access token   -> accessToken
  access_token_secret: '...', // access secret  -> accessSecret
  bearer_token: '...'         // optional; if omitted it is obtained from the consumer key/secret
};
```

Run it with `node app.js`.

## Twitter/X API notes

The bot used to rely on the v1.1 `statuses/filter` stream and `statuses/update`, which are no longer available.
It now uses the API v2 equivalents:

- **Filtered stream** (`GET /2/tweets/search/stream`): the bot adds a stream rule `@<YOUR USER>` (if missing) and
  listens with app-only (bearer token) auth. This endpoint is **not available on the Free tier**; it needs a
  paid access level (Pro or higher / pay-per-use, depending on X's current plans).
- **Replies** (`POST /2/tweets`): posted with user-context OAuth 1.0a using the four keys above. The app must have
  Read and Write permissions.
