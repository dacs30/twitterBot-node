// Created by A2Z F17 and edited by dacs30
// Daniel Shiffman & Danilo Correia

var { TwitterApi, ETwitterStreamEvent } = require('twitter-api-v2');

// the user the bot answers for (without the @)
var SCREEN_NAME = '<YOUR USER>';
var STREAM_RULE_TAG = 'twitterBot-node mentions';

// the api keys and all the stuff is inside the config (hidden here)
// config.js keeps the old twit shape:
// { consumer_key, consumer_secret, access_token, access_token_secret, bearer_token (optional) }
function createClients(config) {
    // user context (OAuth 1.0a), used to post replies
    var userClient = new TwitterApi({
        appKey: config.consumer_key,
        appSecret: config.consumer_secret,
        accessToken: config.access_token,
        accessSecret: config.access_token_secret
    });

    // the v2 filtered stream needs app-only auth (bearer token)
    var appClientPromise = config.bearer_token
        ? Promise.resolve(new TwitterApi(config.bearer_token))
        : new TwitterApi({ appKey: config.consumer_key, appSecret: config.consumer_secret }).appLogin();

    return appClientPromise.then(function (appClient) {
        return { userClient: userClient, appClient: appClient };
    });
}

// v1.1 statuses/filter { track: ['@<YOUR USER>'] } -> v2 filtered stream rule
function ensureStreamRule(appClient) {
    var value = '@' + SCREEN_NAME;
    return appClient.v2.streamRules().then(function (rules) {
        var existing = (rules.data || []).some(function (rule) { return rule.value === value; });
        if (existing) return;
        return appClient.v2.updateStreamRules({ add: [{ value: value, tag: STREAM_RULE_TAG }] });
    });
}

function tweetEvent(userClient, event) {
    var tweet = event.data;
    var users = (event.includes && event.includes.users) || [];
    function findUser(id) {
        return users.find(function (user) { return user.id === id; }) || {};
    }

    // reply to var
    var reply_to = findUser(tweet.in_reply_to_user_id).username;

    // the name of who sent the reply
    var name = findUser(tweet.author_id).username;

    // to follow the thread
    var id = tweet.id;

    // Ok, if this was in reply to me
    if (reply_to === SCREEN_NAME) {

        // the reply text
        var replyText = '@'+name + ' ' + ' hey there! This is my bot. The real me will reply to you soon!';

        // Post that tweet
        return userClient.v2.reply(replyText, id)
            // Make sure it worked!
            .then(function (reply) {
                console.log('Tweeted: ' + reply.data.text);
            })
            .catch(function (err) {
                console.log(err.message);
            });
    }
}

function start(config) {
    return createClients(config).then(function (clients) {
        return ensureStreamRule(clients.appClient).then(function () {
            return clients.appClient.v2.searchStream({
                expansions: ['author_id', 'in_reply_to_user_id'],
                'tweet.fields': ['in_reply_to_user_id', 'author_id'],
                'user.fields': ['username']
            });
        }).then(function (stream) {
            stream.autoReconnect = true;
            stream.on(ETwitterStreamEvent.Data, function (event) {
                tweetEvent(clients.userClient, event);
            });
            stream.on(ETwitterStreamEvent.Error, function (err) {
                console.log(err && err.message ? err.message : err);
            });
            return stream;
        });
    });
}

if (require.main === module) {
    start(require('./config')).catch(function (err) {
        console.error('Failed to start bot: ' + err.message);
        process.exitCode = 1;
    });
}

module.exports = { start: start, tweetEvent: tweetEvent, ensureStreamRule: ensureStreamRule, createClients: createClients };
