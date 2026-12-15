const Command = require('../../framework/Command');
const { PermissionFlagsBits } = require('discord.js');
const request = require('node-superfetch');
const { ImageMagick, MagickFormat } = require('@imagemagick/magick-wasm');

module.exports = class SwirlCommand extends Command {
	constructor(client) {
		super(client, {
			name: 'swirl',
			group: 'edit-image',
			description: 'Draws an image or a user\'s avatar but swirled.',
			throttling: {
				usages: 2,
				duration: 15
			},
			clientPermissions: [PermissionFlagsBits.AttachFiles],
			args: [
				{
					key: 'degrees',
					type: 'integer',
					min: -360,
					max: 360
				},
				{
					key: 'image',
					type: 'image-or-avatar',
					avatarSize: 512,
					default: msg => msg.author.displayAvatarURL({ extension: 'png', size: 512, forceStatic: true })
				}
			]
		});
	}

	async run(msg, { degrees, image }) {
		const { body } = await request.get(image);
		const attachment = await this.editImage(body, degrees);
		if (Buffer.byteLength(attachment) > 2.5e+7) return msg.reply('Resulting image was above 25 MB.');
		return msg.say({ files: [{ attachment, name: 'swirl.png' }] });
	}

	editImage(image, degrees) {
		return new Promise(res => {
			ImageMagick.read(image, magik => {
				magik.swirl(degrees);
				magik.write(MagickFormat.Png, result => {
					return res(Buffer.from(result));
				});
			});
		});
	}
};
