const Command = require('../../framework/Command');
const request = require('node-superfetch');
const { EmbedBuilder, escapeMarkdown } = require('discord.js');
const { stripIndents } = require('common-tags');
const { embedURL } = require('../../util/Util');
const { version } = require('../../package');
const { MANAMOJI_ON } = process.env;
let manamoji;
if (MANAMOJI_ON) manamoji = require('../../manamoji');

module.exports = class MagicCommand extends Command {
	constructor(client) {
		super(client, {
			name: 'magic',
			aliases: ['mtg', 'mtg-card', 'magic-the-gathering', 'magic-the-gathering-card'],
			group: 'search',
			description: 'Responds with info on a Magic: The Gathering card.',
			credit: [
				{
					name: 'Wizards of the Coast',
					url: 'https://company.wizards.com/en',
					reason: 'Original Game',
					reasonURL: 'https://magic.wizards.com/en'
				},
				{
					name: 'Scryfall',
					url: 'https://scryfall.com/',
					reason: 'API',
					reasonURL: 'https://scryfall.com/docs/api'
				}
			],
			flags: [
				{
					key: 'funny',
					description: 'Searches for silver-border and acorn cards.'
				},
				{
					key: 'f',
					description: 'Alias for funny.'
				}
			],
			args: [
				{
					key: 'query',
					type: 'string',
					max: 500,
					default: ''
				}
			]
		});
	}

	async run(msg, { query, flags }) {
		const funny = Boolean(flags.funny || flags.f);
		const card = query ? await this.search(query, funny) : await this.random(funny);
		if (!card) {
			return msg.say(stripIndents`
				Could not find any results.
				${funny ? '' : '_Looking for silver-border or acorn cards? Use the `--funny` flag!_'}
			`);
		}
		let color;
		if (card.color_identity.length > 1) {
			color = 'DarkGold';
		} else if (card.color_identity.length === 0) {
			color = 'Grey';
		} else {
			switch (card.color_identity[0]) {
				case 'W': color = 0xFFFFFF; break;
				case 'U': color = 'Blue'; break;
				case 'B': color = 0x000000; break;
				case 'R': color = 'Red'; break;
				case 'G': color = 'Green'; break;
				case 'C': color = 'Grey'; break;
			}
		}
		const isMDFC = Boolean(card.card_faces);
		const oracleText = isMDFC ? card.card_faces.map(c => c.oracle_text).join('\n\n//\n\n') : card.oracle_text;
		const manaCost = isMDFC ? card.card_faces.map(c => c.mana_cost).join(' // ') : card.mana_cost;
		const img = card.card_faces && card.card_faces.length && card.card_faces[0].image_uris
			? card.card_faces[0].image_uris.normal
			: card.image_uris?.normal;
		const embed = new EmbedBuilder()
			.setURL(card.scryfall_uri)
			.setColor(color)
			.setThumbnail(img || null)
			.setDescription(`**${card.type_line}**\n${this.replaceWithEmoji(oracleText)}`)
			.setTitle(`${this.replaceWithEmoji(manaCost)} ${card.name}`);
		if (card.power && card.toughness) {
			embed.addField('❯ Power/Toughness', escapeMarkdown(`${card.power}/${card.toughness}`), true);
		}
		if (card.loyalty) {
			embed.addField('❯ Loyalty', card.loyalty);
		}
		embed.addField('❯ Price', stripIndents`
			**Non-Foil:** ${embedURL(card.prices.usd ? `$${card.prices.usd}` : '???', card.purchase_uris.tcgplayer)}
			**Foil:** ${embedURL(card.prices.usd_foil ? `$${card.prices.usd_foil}` : '???', card.purchase_uris.tcgplayer)}
		`);
		return msg.embed(embed);
	}

	async search(query, funny = false) {
		try {
			const { body } = await request
				.get('https://api.scryfall.com/cards/search')
				.query({ q: `${query} game:paper${funny ? ' is:funny' : ''}` })
				.set({ 'User-Agent': `Xiao/${version}` });
			if (body.data.length > 1) {
				const filtered = body.data.filter(c => c.name.toLowerCase() === query.toLowerCase())[0];
				if (!filtered) return body.data[0];
				return filtered;
			}
			return body.data[0];
		} catch (err) {
			if (err.status === 404) return null;
			throw err;
		}
	}

	async random(funny) {
		const { body } = await request
			.get('https://api.scryfall.com/cards/random')
			.query({ q: `is:spell game:paper${funny ? ' is:funny' : ''}` })
			.set({ 'User-Agent': `Xiao/${version}` });
		return body;
	}

	replaceWithEmoji(text) {
		if (!MANAMOJI_ON) return text;
		return text
			.replace(/\{W\}/g, `<:manaw:${manamoji.w}>`)
			.replace(/\{U\}/g, `<:manau:${manamoji.u}>`)
			.replace(/\{B\}/g, `<:manab:${manamoji.b}>`)
			.replace(/\{R\}/g, `<:manar:${manamoji.r}>`)
			.replace(/\{G\}/g, `<:manag:${manamoji.g}>`)
			.replace(/\{C\}/g, `<:manac:${manamoji.c}>`)
			.replace(/\{0\}/g, `<:mana0:${manamoji[0]}>`)
			.replace(/\{1\}/g, `<:mana1:${manamoji[1]}>`)
			.replace(/\{2\}/g, `<:mana2:${manamoji[2]}>`)
			.replace(/\{3\}/g, `<:mana3:${manamoji[3]}>`)
			.replace(/\{4\}/g, `<:mana4:${manamoji[4]}>`)
			.replace(/\{5\}/g, `<:mana5:${manamoji[5]}>`)
			.replace(/\{6\}/g, `<:mana6:${manamoji[6]}>`)
			.replace(/\{7\}/g, `<:mana7:${manamoji[7]}>`)
			.replace(/\{8\}/g, `<:mana8:${manamoji[8]}>`)
			.replace(/\{9\}/g, `<:mana9:${manamoji[9]}>`)
			.replace(/\{10\}/g, `<:mana10:${manamoji[10]}>`)
			.replace(/\{11\}/g, `<:mana11:${manamoji[11]}>`)
			.replace(/\{12\}/g, `<:mana12:${manamoji[12]}>`)
			.replace(/\{13\}/g, `<:mana13:${manamoji[13]}>`)
			.replace(/\{14\}/g, `<:mana14:${manamoji[14]}>`)
			.replace(/\{15\}/g, `<:mana15:${manamoji[15]}>`)
			.replace(/\{16\}/g, `<:mana16:${manamoji[16]}>`)
			.replace(/\{17\}/g, `<:mana17:${manamoji[17]}>`)
			.replace(/\{18\}/g, `<:mana18:${manamoji[18]}>`)
			.replace(/\{19\}/g, `<:mana19:${manamoji[19]}>`)
			.replace(/\{20\}/g, `<:mana20:${manamoji[20]}>`)
			.replace(/\{X\}/g, `<:manax:${manamoji.x}>`)
			.replace(/\{T\}/g, `<:manat:${manamoji.t}>`)
			.replace(/\{W\/P\}/g, `<:manawp:${manamoji.wp}>`)
			.replace(/\{U\/P\}/g, `<:manaup:${manamoji.up}>`)
			.replace(/\{B\/P\}/g, `<:manabp:${manamoji.bp}>`)
			.replace(/\{R\/P\}/g, `<:manarp:${manamoji.rp}>`)
			.replace(/\{G\/P\}/g, `<:managp:${manamoji.gp}>`)
			.replace(/\{2\/W\}/g, `<:mana2w:${manamoji['2w']}>`)
			.replace(/\{2\/U\}/g, `<:mana2u:${manamoji['2u']}>`)
			.replace(/\{2\/B\}/g, `<:mana2b:${manamoji['2b']}>`)
			.replace(/\{2\/R\}/g, `<:mana2r:${manamoji['2r']}>`)
			.replace(/\{2\/G\}/g, `<:mana2g:${manamoji['2g']}>`)
			.replace(/\{B\/G\}/g, `<:manabg:${manamoji.bg}>`)
			.replace(/\{B\/R\}/g, `<:manabr:${manamoji.br}>`)
			.replace(/\{W\/B\}/g, `<:manawb:${manamoji.wb}>`)
			.replace(/\{U\/B\}/g, `<:manaub:${manamoji.ub}>`)
			.replace(/\{G\/U\}/g, `<:managu:${manamoji.gu}>`)
			.replace(/\{R\/G\}/g, `<:manarg:${manamoji.rg}>`)
			.replace(/\{R\/W\}/g, `<:manarw:${manamoji.rw}>`)
			.replace(/\{U\/R\}/g, `<:manaur:${manamoji.ur}>`)
			.replace(/\{W\/U\}/g, `<:manawu:${manamoji.wu}>`)
			.replace(/\{G\/W\}/g, `<:managw:${manamoji.gw}>`)
			.replace(/\{W\/C\}/g, `<:manawc:${manamoji.wc}>`)
			.replace(/\{U\/C\}/g, `<:manauc:${manamoji.uc}>`)
			.replace(/\{B\/C\}/g, `<:manabc:${manamoji.bc}>`)
			.replace(/\{R\/C\}/g, `<:manarc:${manamoji.rc}>`)
			.replace(/\{G\/C\}/g, `<:managc:${manamoji.gc}>`)
			.replace(/\{B\/G\/P\}/g, `<:manabgp:${manamoji.bgp}>`)
			.replace(/\{B\/R\/P\}/g, `<:manabrp:${manamoji.brp}>`)
			.replace(/\{W\/B\/P\}/g, `<:manawbp:${manamoji.wbp}>`)
			.replace(/\{U\/B\/P\}/g, `<:manaubp:${manamoji.ubp}>`)
			.replace(/\{G\/U\/P\}/g, `<:managup:${manamoji.gup}>`)
			.replace(/\{R\/G\/P\}/g, `<:manargp:${manamoji.rgp}>`)
			.replace(/\{R\/W\/P\}/g, `<:manarwp:${manamoji.rwp}>`)
			.replace(/\{U\/R\/P\}/g, `<:manaurp:${manamoji.urp}>`)
			.replace(/\{W\/U\/P\}/g, `<:manawup:${manamoji.wup}>`)
			.replace(/\{G\/W\/P\}/g, `<:managwp:${manamoji.gwp}>`)
			.replace(/\{A\}/g, `<:manaa:${manamoji.a}>`)
			.replace(/\{E\}/g, `<:manae:${manamoji.e}>`)
			.replace(/\{Q\}/g, `<:manaq:${manamoji.q}>`)
			.replace(/\{H\}/g, `<:manah:${manamoji.h}>`)
			.replace(/\{P\}/g, `<:manap:${manamoji.p}>`)
			.replace(/\{100\}/g, `<:mana100:${manamoji[100]}>`)
			.replace(/\{∞\}/g, `<:manainfinity:${manamoji.infinity}>`)
			.replace(/\{1000000\}/g, `<:mana1000000:${manamoji[1000000]}>`)
			.replace(/\{½\}/g, `<:manahalf:${manamoji.half}>`)
			.replace(/\{HW\}/g, `<:manahw:${manamoji.hw}>`)
			.replace(/\{HR\}/g, `<:manahr:${manamoji.hr}>`)
			.replace(/\{Y\}/g, `<:manay:${manamoji.y}>`)
			.replace(/\{Z\}/g, `<:manaz:${manamoji.z}>`)
			.replace(/\{C\/P\}/g, `<:manacp:${manamoji.cp}>`)
			.replace(/\{D\}/g, `<:manad:${manamoji.d}>`)
			.replace(/\{L\}/g, `<:manal:${manamoji.l}>`)
			.replace(/\{TK\}/g, `<:manatk:${manamoji.tk}>`)
			.replace(/\{S\}/g, `<:manas:${manamoji.s}>`);
	}
};
