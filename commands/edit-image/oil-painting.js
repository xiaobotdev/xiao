const Command = require('../../framework/Command');
const { PermissionFlagsBits } = require('discord.js');
const request = require('node-superfetch');
const { ImageMagick, MagickFormat } = require('@imagemagick/magick-wasm');

module.exports = class OilPaintingCommand extends Command {
	constructor(client) {
		super(client, {
			name: 'oil-painting',
			aliases: ['oil', 'paint', 'painting'],
			group: 'edit-image',
			description: 'Draws an image or a user\'s avatar but with oil paints.',
			throttling: {
				usages: 2,
				duration: 15
			},
			clientPermissions: [PermissionFlagsBits.AttachFiles],
			args: [
				{
					key: 'image',
					type: 'image-or-avatar',
					avatarSize: 512,
					default: msg => msg.author.displayAvatarURL({ extension: 'png', size: 512, forceStatic: true })
				}
			]
		});
	}

	async run(msg, { image }) {
		const { body } = await request.get(image);
		const attachment = await this.editImage(body);
		if (Buffer.byteLength(attachment) > 2.5e+7) return msg.reply('Resulting image was above 25 MB.');
		return msg.say({ files: [{ attachment, name: 'oil-painting.png' }] });
	}
	
	editImage(image) {
		return new Promise(res => {
			ImageMagick.read(image, magik => {
				magik.oilPaint(5);
				magik.write(MagickFormat.Png, result => {
					return res(Buffer.from(result));
				});
			});
		});
	}
};
