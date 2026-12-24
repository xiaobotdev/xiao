const request = require('node-superfetch');
const cheerio = require('cheerio');
const { oneLine, stripIndents } = require('common-tags');

module.exports = class TaffNDaisy {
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
				await this.client.redis.db.set('taff-n-daisy', this.current);
				await this.sendUpdates(this.current);
				this.setUpdateInterval(8.64e+7);
			} catch (err) {
				this.client.logger.error(`[TAFFNDAISY] Failed to fetch latest comic.\n${err.stack}`);
			}
		}, time);
	}

	async fetchTotal(force = false) {
		if (this.current && !force) return this.current;
		const { text } = await request.get('https://taffndaisy.neocities.org/feed.xml');
		const $ = cheerio.load(text, { xmlMode: true });
    	const guid = $('channel > item').first().find('guid').text().trim();
    	this.current = Number(new URL(guid).searchParams.get('pg'));
		return this.current;
	}

	async fetchComic(number) {
		if (this.cache.has(number)) return this.cache.get(number);
		await this.fetchComics();
		return this.cache.get(number);
	}

	async fetchComics() {
	    const { text } = await request.get('https://taffndaisy.neocities.org/js/comic_settings.js');
		const blocks = text.match(/\{\s*pgNum:\s*\d+[\s\S]*?\n\s*\},/g) || [];
    	for (const block of blocks) {
        	const number = Number(block.match(/pgNum:\s*(\d+)/)?.[1]);
			if (this.cache.has(number)) continue;
        	const title = block.match(/title:\s*"([^"]*)"/)?.[1];
        	const date = block.match(/writeDate\((\d+),\s*(\d+),\s*(\d+)\)/);
        	const notes = block.match(/authorNotes:\s*`([\s\S]*?)`/)?.[1].trim() || '';
        	const ext = block.match(/ext:\s*"([^"]+)"/)?.[1] || 'jpg';
       		this.cache.set(number, {
            	number,
            	title,
            	date: date ? `${date[1]}-${date[2].padStart(2, '0')}-${date[3].padStart(2, '0')}` : null,
            	image: `https://taffndaisy.neocities.org/img/comics/pg${number}.${ext}`,
            	url: `https://taffndaisy.neocities.org/?pg=${number}`,
            	alt: oneLine(cheerio.load(notes).text().trim())
        	});
    	}
    	return this.cache;
	}

	async sendUpdates(comic) {
		const channels = this.client.channels.cache.filter(
			channel => channel.guild && channel.topic && channel.topic.includes('<xiao:taff-n-daisy>')
		);
		const { number, title, date, image, url, alt } = await this.fetchComic(comic);
		for (const channel of channels.values()) {
			try {
				const everyone = channel.topic.includes('<xiao:ping-for-comics>');
				await channel.send({
					content: stripIndents`
						${everyone ? '@everyone ' : ''}**NEW TAFF N' DAISY COMIC!**
						[**${date} - ${number}: ${title}**](<${url}>)
						_${alt}_
					`,
					files: [image],
					allowedMentions: { parse: ['everyone'] }
				});
			} catch {
				continue;
			}
		}
	}
};
