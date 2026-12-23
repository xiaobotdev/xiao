const request = require('node-superfetch');
const { EmbedBuilder } = require('discord.js');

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
                const channels = this.client.channels.cache.filter(
                    channel => channel.guild && channel.topic && channel.topic.includes('<xiao:xkcd>')
                );
                const data = await this.fetchComic(this.current);
                const embed = this.makeEmbed(data);
                for (const channel of channels.values()) {
                    try {
                        const everyone = channel.topic.includes('<xiao:ping-for-comics>');
                        await channel.send(`${everyone ? '@everyone ' : ''}**NEW XKCD COMIC!**`, {
                            embeds: [embed],
                            allowedMentions: { parse: ['everyone'] }
                        });
                    } catch {
                        continue;
                    }
                }
                this.setUpdateInterval(8.64e+7);
            } catch (err) {
                client.logger.error(`[XKCD] Failed to fetch latest comic.\n${err.stack}`);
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

    makeEmbed(body) {
        return new EmbedBuilder()
			.setTitle(`${body.num} - ${body.title}`)
			.setColor(0x9797FF)
			.setURL(`https://xkcd.com/${body.num}`)
			.setImage(body.img)
			.setFooter({ text: body.alt });
    }
};
