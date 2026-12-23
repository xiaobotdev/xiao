const Command = require('../../framework/Command');
const { PermissionFlagsBits } = require('discord.js');
const { stripIndents } = require('common-tags');
const types = ['random', 'today'];

module.exports = class TiffAndEveCommand extends Command {
	constructor(client) {
		super(client, {
			name: 'tiff-and-eve',
			aliases: ['tiff-eve', 'tiff', 'tae'],
			group: 'comics',
			description: 'Responds with a Tiff and Eve comic, either today\'s, a random one, or a specific one.',
			clientPermissions: [PermissionFlagsBits.EmbedLinks],
			credit: [
				{
					name: 'Fran Sundblad',
					url: 'https://www.fransundblad.com/',
					reason: 'Original Comic',
					reasonURL: 'https://www.fransundblad.com/tiff-and-eve/'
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
		const current = await this.client.comics.tiff.fetchTotal(Boolean(flags.force || flags.f));
		if (query === 'today') {
			const { title, alt, images, date } = await this.client.comics.tiff.fetchComic(current);
			return msg.say(stripIndents`
				[**${date} - ${title}**](https://www.fransundblad.com/tiff-and-eve/${current}/)
				_${alt}_
			`, { files: images });
		}
		if (query === 'random') {
			const random = Math.floor(Math.random() * (current + 1));
			const { title, alt, images, date } = await this.client.comics.tiff.fetchComic(random);
			return msg.say(stripIndents`
				[**${date} - ${title}**](https://www.fransundblad.com/tiff-and-eve/${random}/)
				_${alt}_
			`, { files: images });
		}
		const choice = Number.parseInt(query, 10);
		if (current < choice) return msg.say('Could not find any results.');
		const { title, alt, images, date } = await this.client.comics.tiff.fetchComic(choice);
		return msg.say(stripIndents`
			[**${date} - ${title}**](https://www.fransundblad.com/tiff-and-eve/${choice}/)
			_${alt}_
		`, { files: images });
	}
};
