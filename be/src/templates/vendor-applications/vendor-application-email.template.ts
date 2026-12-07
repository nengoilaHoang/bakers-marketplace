type VendorApplicationEmail =
	| { kind: 'verify'; brandName: string; actionUrl: string }
	| { kind: 'approved'; brandName: string; actionUrl: string; email: string; signInMethod: 'PASSWORD' | 'GOOGLE' }
	| { kind: 'declined'; brandName: string; actionUrl: string; reason: string };

function escapeHtml(value: string): string {
	return value.replace(/[&<>'"]/g, (character) => {
		const entities: Record<string, string> = {
			'&': '&amp;',
			'<': '&lt;',
			'>': '&gt;',
			"'": '&#39;',
			'"': '&quot;',
		};

		return entities[character];
	});
}

/** Wording of each email about a vendor sign-up: plain paragraphs, one button. */
function contentOf(mail: VendorApplicationEmail): {
	subject: string;
	heading: string;
	paragraphs: string[];
	button: string;
	note?: string;
} {
	switch (mail.kind) {
		case 'verify':
			return {
				subject: 'Xác minh email đăng ký bán hàng',
				heading: 'Xác minh email đăng ký bán hàng',
				paragraphs: [
					`Bạn vừa gửi đơn đăng ký mở tiệm "${mail.brandName}" trên Bakers Marketplace.`,
					'Hãy xác minh địa chỉ email để đơn được chuyển tới ban quản trị xét duyệt.',
				],
				button: 'Xác minh email',
				note: 'Liên kết hết hạn sau 24 giờ. Nếu bạn không gửi đơn này, hãy bỏ qua email.',
			};
		case 'approved':
			return {
				subject: 'Đơn đăng ký bán hàng đã được duyệt',
				heading: 'Chào mừng bạn đến với Bakers Marketplace',
				paragraphs: [
					`Đơn đăng ký mở tiệm "${mail.brandName}" đã được duyệt và tài khoản cửa hàng của bạn đã sẵn sàng.`,
					mail.signInMethod === 'GOOGLE'
						? `Đăng nhập bằng Google với tài khoản ${mail.email}.`
						: `Đăng nhập bằng email ${mail.email} và mật khẩu bạn đã đặt khi đăng ký.`,
				],
				button: 'Đăng nhập',
			};
		case 'declined':
			return {
				subject: 'Đơn đăng ký bán hàng chưa được duyệt',
				heading: 'Đơn đăng ký bán hàng chưa được duyệt',
				paragraphs: [
					`Rất tiếc, đơn đăng ký mở tiệm "${mail.brandName}" chưa được duyệt.`,
					`Lý do: ${mail.reason}`,
					'Bạn có thể sửa lại thông tin và gửi một đơn đăng ký mới.',
				],
				button: 'Gửi đơn mới',
			};
	}
}

export function createVendorApplicationEmail(mail: VendorApplicationEmail): {
	subject: string;
	html: string;
	text: string;
} {
	const content = contentOf(mail);
	const safeUrl = escapeHtml(mail.actionUrl);
	const paragraphs = content.paragraphs
		.map(
			(paragraph) =>
				`<p style="margin:0 0 16px;font-size:16px;line-height:1.6;">${escapeHtml(paragraph)}</p>`,
		)
		.join('\n\t\t\t\t\t\t\t');

	return {
		subject: content.subject,
		html: `<!doctype html>
<html lang="vi">
<head>
	<meta charset="utf-8">
	<meta name="viewport" content="width=device-width, initial-scale=1">
	<title>${escapeHtml(content.subject)}</title>
</head>
<body style="margin:0;padding:0;background:#f4f4f4;color:#111111;font-family:Arial,Helvetica,sans-serif;">
	<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background:#f4f4f4;padding:32px 16px;">
		<tr>
			<td align="center">
				<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:600px;background:#ffffff;border:1px solid #111111;">
					<tr>
						<td style="padding:24px 32px;border-bottom:1px solid #111111;font-size:20px;font-weight:700;">Bakers Marketplace</td>
					</tr>
					<tr>
						<td style="padding:40px 32px;">
							<h1 style="margin:0 0 20px;font-size:28px;line-height:1.25;color:#111111;">${escapeHtml(content.heading)}</h1>
							${paragraphs}
							<table role="presentation" cellspacing="0" cellpadding="0" border="0" style="margin-top:12px;">
								<tr>
									<td style="background:#111111;">
										<a href="${safeUrl}" role="button" style="display:inline-block;padding:14px 24px;color:#ffffff;text-decoration:none;font-size:16px;font-weight:700;" target="_blank" rel="noopener noreferrer">${escapeHtml(content.button)}</a>
									</td>
								</tr>
							</table>
							${content.note ? `<p style="margin:28px 0 0;font-size:14px;line-height:1.6;color:#444444;">${escapeHtml(content.note)}</p>` : ''}
						</td>
					</tr>
					<tr>
						<td style="padding:20px 32px;border-top:1px solid #111111;font-size:12px;line-height:1.5;color:#555555;">Email tự động từ Bakers Marketplace Support.</td>
					</tr>
				</table>
			</td>
		</tr>
	</table>
</body>
</html>`,
		text: [
			'Bakers Marketplace',
			'',
			content.heading,
			...content.paragraphs,
			`${content.button}: ${mail.actionUrl}`,
			...(content.note ? ['', content.note] : []),
		].join('\n'),
	};
}
