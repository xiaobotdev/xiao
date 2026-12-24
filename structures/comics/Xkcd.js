const request = require('node-superfetch');
const { stripIndents } = require('common-tags');

module.exports = class Xkcd {
	constructor(client) {
		Object.defineProperty(this, 'client', { value: client });

		this.current = null;
		this.cache = new Map();
	}

	setUpdateInterval(time = 3.6e+6) {
		setTimeout(async () => {
			try {
				const oldTotal = this.current;
				await this.fetchTotal(true);
				if (oldTotal === this.current) {
					this.setUpdateInterval();
					return;
				}
				await this.client.redis.db.set('xkcd', this.current);
				await this.sendUpdates(this.current);
				this.setUpdateInterval(8.64e+7);
			} catch (err) {
				this.client.logger.error(`[XKCD] Failed to fetch latest comic.\n${err.stack}`);
			}
		}, time);
	}

	async fetchTotal(force = false) {
		if (this.current && !force) return this.current;
		const { body } = await request.get('https://xkcd.com/info.0.json');
		this.current = body.num;
		this.cache.set(body.num, {
			num: body.num,
			title: body.title,
			img: body.img,
			alt: body.alt
		});
		return this.current;
	}

	async fetchComic(number) {
		if (this.cache.has(number)) return this.cache.get(number);
		const { body } = await request.get(`https://xkcd.com/${number}/info.0.json`);
		this.cache.set(body.num, {
			num: body.num,
			title: body.title,
			img: body.img,
			alt: body.alt
		});
		return body;
	}

	async sendUpdates(comic) {
		const channels = this.client.channels.cache.filter(
			channel => channel.guild && channel.topic && channel.topic.includes('<xiao:xkcd>')
		);
		const { num, title, img, alt } = await this.fetchComic(comic);
		for (const channel of channels.values()) {
			try {
				const everyone = channel.topic.includes('<xiao:ping-for-comics>');
				await channel.send({
					content: stripIndents`
						${everyone ? '@everyone ' : ''}**NEW XKCD COMIC!**
						[**${num}: ${title}**](<https://xkcd.com/${num}>)
						_${alt}_
					`,
					files: [img],
					allowedMentions: { parse: ['everyone'] }
				});
			} catch {
				continue;
			}
		}
	}
};
