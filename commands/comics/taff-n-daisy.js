const Command = require('../../framework/Command');
const { PermissionFlagsBits } = require('discord.js');
const { stripIndents } = require('common-tags');
const types = ['random', 'today'];

module.exports = class TaffNDaisyCommand extends Command {
	constructor(client) {
		super(client, {
			name: 'taff-n-daisy',
			aliases: ['daisy', 'taff', 'tnd', 'taff-and-daisy', 'tad'],
			group: 'comics',
			description: 'Responds with a Taff N\' Daisy comic, either today\'s, a random one, or a specific one.',
			clientPermissions: [PermissionFlagsBits.EmbedLinks],
			credit: [
				{
					name: '.DLL',
					url: 'https://bsky.app/profile/did:plc:7tbbbyccta4fbedxs274uz2n',
					reason: 'Original Comic',
					reasonURL: 'https://taffndaisy.neocities.org/'
				}
			],
			flags: [
				{
					key: 'force',
					description: 'Forces an update to the comic count.'
				},
				{
					key: 'f',
					description: 'Alias for force.'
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

	async run(msg, { query, flags }) {
		const current = await this.client.comics.taff.fetchTotal(Boolean(flags.force || flags.f));
		if (query === 'today') {
			const { number, title, date, image, url, alt } = await this.client.comics.taff.fetchComic(current);
			return msg.say(stripIndents`
				[**${date} - ${number}: ${title}**](<${url}>)
				_${alt}_
			`, { files: [image] });
		}
		if (query === 'random') {
			const random = Math.floor(Math.random() * (current + 1));
			const { number, title, date, image, url, alt } = await this.client.comics.taff.fetchComic(random);
			return msg.say(stripIndents`
				[**${date} - ${number}: ${title}**](<${url}>)
				_${alt}_
			`, { files: [image] });
		}
		const choice = Number.parseInt(query, 10);
		if (current < choice) return msg.say('Could not find any results.');
		const { number, title, date, image, url, alt } = await this.client.comics.taff.fetchComic(choice);
		return msg.say(stripIndents`
			[**${date} - ${number}: ${title}**](<${url}>)
			_${alt}_
		`, { files: [image] });
	}
};
