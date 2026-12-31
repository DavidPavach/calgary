export function fileToBase64(file: File): Promise<string> {
	return new Promise((resolve, reject) => {
		const reader = new FileReader();

		reader.onload = () => {
			if (typeof reader.result !== "string") {
				reject(new Error("Failed to read file."));
				return;
			}

			const base64 = reader.result.split(",")[1];

			if (!base64) {
				reject(new Error("Invalid file content."));
				return;
			}

			resolve(base64);
		};

		reader.onerror = () => {
			reject(reader.error ?? new Error("Failed to read file."));
		};

		reader.readAsDataURL(file);
	});
}
