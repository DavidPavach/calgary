import QRCode from "qrcode";
import { useEffect, useRef, useState } from "react";

interface QrModalProps {
	documentNumber: string;
	title: string;
	verifyBaseUrl: string;
	onClose: () => void;
}

export function QrModal({
	documentNumber,
	title,
	verifyBaseUrl,
	onClose,
}: QrModalProps) {
	const canvasRef = useRef<HTMLCanvasElement>(null);
	const [fgColor, setFgColor] = useState("#0f172a");
	const [accentColor, setAccentColor] = useState("#2563eb");
	const verifyUrl = `${verifyBaseUrl}/verify/index.html?doc=${encodeURIComponent(documentNumber)}`;
	useEffect(() => {
		const draw = async () => {
			const canvas = canvasRef.current;
			if (!canvas) return;
			const ctx = canvas.getContext("2d");
			if (!ctx) return;

			const qrSize = 280;
			const pad = 28;
			const footerH = 72;
			canvas.width = qrSize + pad * 2;
			canvas.height = qrSize + pad * 2 + footerH;

			// White card background
			ctx.fillStyle = "#ffffff";
			ctx.fillRect(0, 0, canvas.width, canvas.height);

			// Border frame
			ctx.strokeStyle = accentColor;
			ctx.lineWidth = 6;
			ctx.strokeRect(3, 3, canvas.width - 6, canvas.height - 6);

			// Render QR onto offscreen canvas
			const qrCanvas = document.createElement("canvas");
			await QRCode.toCanvas(qrCanvas, verifyUrl, {
				width: qrSize,
				margin: 1,
				color: { dark: fgColor, light: "#ffffff" },
			});
			ctx.drawImage(qrCanvas, pad, pad);

			// Text footer
			ctx.fillStyle = accentColor;
			ctx.font = "bold 18px sans-serif";
			ctx.textAlign = "center";
			ctx.fillText(documentNumber, canvas.width / 2, qrSize + pad + 28);

			ctx.fillStyle = "#475569";
			ctx.font = "12px sans-serif";
			const label = title.length > 34 ? `${title.slice(0, 31)}...` : title;
			ctx.fillText(label, canvas.width / 2, qrSize + pad + 50);
		};

		draw();
	}, [verifyUrl, fgColor, accentColor, documentNumber, title]);

	const handleDownload = () => {
		const canvas = canvasRef.current;
		if (!canvas) return;
		const link = document.createElement("a");
		link.download = `QR-${documentNumber}.png`;
		link.href = canvas.toDataURL("image/png");
		link.click();
	};

	return (
		<div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
			<div className="w-full max-w-sm rounded-xl bg-white p-4 md:p-5 xl:p-6 shadow-2xl">
				<div className="mb-4 flex items-center justify-between">
					<h3 className="text-lg md:text-xl xl:text-2xl font-semibold text-slate-900">
						QR Code
					</h3>
					<button
						type="button"
						onClick={onClose}
						className="text-slate-500 hover:text-red-600"
					>
						✕
					</button>
				</div>

				<div className="mb-4 flex justify-center">
					<canvas ref={canvasRef} className="max-w-full rounded-lg shadow" />
				</div>

				<div className="mb-4 grid grid-cols-2 gap-3 smallText">
					<label className="flex flex-col gap-1 text-slate-700">
						QR Color
						<input
							type="color"
							value={fgColor}
							onChange={(e) => setFgColor(e.target.value)}
							className="h-9 w-full cursor-pointer rounded border"
						/>
					</label>
					<label className="flex flex-col gap-1 text-slate-700">
						Frame / Text
						<input
							type="color"
							value={accentColor}
							onChange={(e) => setAccentColor(e.target.value)}
							className="h-9 w-full cursor-pointer rounded border"
						/>
					</label>
				</div>

				<p className="mb-4 break-all rounded bg-slate-100 p-2 smallestText text-slate-600">
					{verifyUrl}
				</p>

				<div className="flex gap-2">
					<button
						type="button"
						onClick={handleDownload}
						className="flex-1 rounded-lg bg-blue-600 px-4 py-2 smallText font-medium text-white hover:bg-blue-700"
					>
						Download PNG
					</button>
					<button
						type="button"
						onClick={() => navigator.clipboard.writeText(verifyUrl)}
						className="rounded-lg border border-slate-300 px-4 py-2 smallText font-medium text-slate-700 hover:bg-slate-50"
					>
						Copy Link
					</button>
				</div>
			</div>
		</div>
	);
}
