const Command = require('../../framework/Command');
const { PermissionFlagsBits } = require('discord.js');
const request = require('node-superfetch');
const { ImageMagick, MagickFormat, NoiseType } = require('@imagemagick/magick-wasm');
const types = Object.keys(NoiseType).filter(type => type !== 'Undefined').map(type => type.toLowerCase());
const { firstUpperCase } = require('../../util/Util');

module.exports = class NoiseCommand extends Command {
	constructor(client) {
		super(client, {
			name: 'noise',
			group: 'edit-image',
			description: 'Draws an image or a user\'s avatar but with noise.',
			details: `**Types:** ${types.join(', ')}`,
			throttling: {
				usages: 2,
				duration: 15
			},
			clientPermissions: [PermissionFlagsBits.AttachFiles],
			args: [
				{
					key: 'type',
					type: 'string',
					oneOf: types,
					default: 'poisson'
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

	async run(msg, { type, image }) {
		const { body } = await request.get(image);
		const attachment = await this.editImage(body, type);
		if (Buffer.byteLength(attachment) > 2.5e+7) return msg.reply('Resulting image was above 25 MB.');
		return msg.say({ files: [{ attachment, name: 'noise.png' }] });
	}

	editImage(image, type) {
		return new Promise(res => {
			ImageMagick.read(image, magik => {
				if (type === 'multiplicativegaussian') type = 'multiplicativeGaussian';
				magik.addNoise(NoiseType[firstUpperCase(type)]);
				magik.write(MagickFormat.Png, result => {
					return res(Buffer.from(result));
				});
			});
		});
	}
};
