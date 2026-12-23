const request = require('node-superfetch');
const cheerio = require('cheerio');
const { decode: decodeHTML } = require('html-entities');
const { oneLine, stripIndents } = require('common-tags');

module.exports = class TiffAndEve {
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
                const channels = this.client.channels.cache.filter(
                    channel => channel.guild && channel.topic && channel.topic.includes('<xiao:tiff-and-eve>')
                );
                const { title, alt, images, date } = await this.fetchComic(this.current);
                for (const channel of channels.values()) {
                    try {
                        const everyone = channel.topic.includes('<xiao:ping-for-comics>');
                        await channel.send(stripIndents`
                            ${everyone ? '@everyone ' : ''}**NEW TIFF AND EVE COMIC!**
                            [**${date} - ${title}**](https://www.fransundblad.com/tiff-and-eve/${random}/)
                            _${alt}_
                        `, { files: images, allowedMentions: { parse: ['everyone'] } });
                    } catch {
                        continue;
                    }
                }
                this.setUpdateInterval(8.64e+7);
            } catch (err) {
                client.logger.error(`[TIFFANDEVE] Failed to fetch latest comic.\n${err.stack}`);
            }
        }, time);
    }

    async fetchTotal(force = false) {
        if (this.current && !force) return this.current;
        const { text } = await request.get('https://www.fransundblad.com/tiff-and-eve/');
        const $ = cheerio.load(text);
        this.current = Number.parseInt($('h6.colibri-word-wrap').first().text().trim().match(/(\d+)/)[1], 10);
        return this.current;
    }

    async fetchComic(number) {
        if (this.cache.has(number)) return this.cache.get(number);
        const { text } = await request.get(`https://www.fransundblad.com/tiff-and-eve/${number}/`);
        const $ = cheerio.load(text);
        const images = $('img.attachment-full.size-full')
            .map((_, element) => $(element).attr('src'))
            .get()
            .filter(Boolean);
        const data = {
            title: decodeHTML($('h1.colibri-word-wrap').first().text().trim()),
            images,
            alt: oneLine(decodeHTML($('div.colibri-post-excerpt').first().text().trim())),
            date: $('div.metadata-item').eq(1).text().trim()
        };
        this.cache.set(number, data);
        return data;
    }
};
