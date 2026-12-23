const Command = require('../../framework/Command');
const { PermissionFlagsBits } = require('discord.js');
const { stripIndents } = require('common-tags');
const types = ['random', 'today'];

module.exports = class XKCDCommand extends Command {
	constructor(client) {
		super(client, {
			name: 'xkcd',
			aliases: ['kcd'],
			group: 'comics',
			description: 'Responds with an XKCD comic, either today\'s, a random one, or a specific one.',
			clientPermissions: [PermissionFlagsBits.EmbedLinks],
			credit: [
				{
					name: 'xkcd',
					url: 'https://xkcd.com/',
					reason: 'API',
					reasonURL: 'https://xkcd.com/json.html'
				}
			],
			args: [
				{
					key: 'query',
					type: 'string',
					default: 'today',
					validate: query => {
						if (types.includes(query.toLowerCase())) return true;
						const num = Number.parseInt(query, 10);
						if (!Number.isNaN(num) && num > 0) return true;
						return `Invalid query, please enter either today, random, or a specific comic number.`;
					},
					parse: query => query.toLowerCase()
				}
			]
		});
	}

	async run(msg, { query }) {
		const current = await this.client.comics.xkcd.fetchTotal();
		if (query === 'today') {
			const { num, title, img, alt } = await this.client.comics.xkcd.fetchComic(current);
			return msg.say(stripIndents`
				[**${num}: ${title}**](<https://xkcd.com/${num}>)
				_${alt}_
			`, { files: [img] });
		}
		if (query === 'random') {
			const random = Math.floor(Math.random() * current.body.num) + 1;
			const { num, title, img, alt } = await this.client.comics.xkcd.fetchComic(random);
			return msg.say(stripIndents`
				[**${num}: ${title}**](<https://xkcd.com/${num}>)
				_${alt}_
			`, { files: [img] });
		}
		const choice = Number.parseInt(query, 10);
		if (current < choice) return msg.say('Could not find any results.');
		const { num, title, img, alt } = await this.client.comics.xkcd.fetchComic(choice);
		return msg.say(stripIndents`
			[**${num}: ${title}**](<https://xkcd.com/${num}>)
			_${alt}_
		`, { files: [img] });
	}
};
