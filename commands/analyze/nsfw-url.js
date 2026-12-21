const Command = require('../../framework/Command');
const { isUrlNSFW } = require('../../util/Util');

module.exports = class NsfwUrlCommand extends Command {
	constructor(client) {
		super(client, {
			name: 'nsfw-url',
			aliases: ['nsfw-uri', 'url-nsfw', 'uri-nsfw'],
			group: 'analyze',
			description: 'Determines if a URL is NSFW.',
			credit: [
				{
					name: 'NetAPI',
					url: 'https://netapi.com/list-of-adult-websites/',
					reason: 'Adult Site List'
				}
			],
			args: [
				{
					key: 'url',
					type: 'url'
				}
			]
		});
	}

	async run(msg, { url }) {
		const nsfw = await isUrlNSFW(url, this.client.adultSiteList);
		if (nsfw === null) return msg.reply('❔ This site sent an error, or just didn\'t respond.');
		if (!nsfw) return msg.reply('👍 This site is SFW!');
		return msg.reply('👎 This site is NSFW.');
	}
};
