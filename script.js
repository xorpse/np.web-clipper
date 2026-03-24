function transformContent(content, noteTitle) {
	const lines = content.split('\n');
	const transformed = [];
	let inFrontmatter = false;
	let frontmatterDone = false;
	let titleInserted = false;

	for (let i = 0; i < lines.length; i++) {
		const line = lines[i];

		if (i === 0 && line.trim() === '---') {
			inFrontmatter = true;
			transformed.push(line);
			continue;
		}

		if (inFrontmatter) {
			if (line.trim() === '---') {
				inFrontmatter = false;
				frontmatterDone = true;
				transformed.push(line);
				if (noteTitle && !titleInserted) {
					transformed.push(`# ${noteTitle}`);
					titleInserted = true;
				}
				continue;
			}
			transformed.push(unquoteFrontmatterValue(line));
			continue;
		}

		if (!titleInserted && !frontmatterDone && noteTitle) {
			transformed.push(`# ${noteTitle}`);
			titleInserted = true;
		}

		transformed.push(line);
	}

	return transformed.join('\n');
}

function unquoteFrontmatterValue(line) {
	const match = line.match(/^(\s*(?:"[^"]*"|'[^']*'|[^:]+)\s*:\s*)"(.*)"(\s*)$/);
	if (match) {
		return match[1] + match[2] + match[3];
	}
	const listMatch = line.match(/^(\s*-\s*)"(.*)"(\s*)$/);
	if (listMatch) {
		return listMatch[1] + listMatch[2] + listMatch[3];
	}
	return line;
}

function getTodayDateString() {
	const now = new Date();
	const y = now.getFullYear();
	const m = String(now.getMonth() + 1).padStart(2, '0');
	const d = String(now.getDate()).padStart(2, '0');
	return `${y}${m}${d}`;
}

async function clipFromClipboard(behavior, noteTitle, folder) {
	const rawContent = Clipboard.string;

	if (!rawContent) {
		console.log('Web Clipper: No content found in clipboard');
		return;
	}

	const content = transformContent(rawContent, noteTitle);

	switch (behavior) {
		case 'create': {
			const filename = DataStore.newNoteWithContent(content, folder || '');
			console.log(`Web Clipper: Created note ${filename}`);
			break;
		}

		case 'overwrite': {
			const notes = DataStore.projectNoteByTitle(noteTitle, true, true);
			if (notes && notes.length > 0) {
				notes[0].content = content;
				console.log(`Web Clipper: Overwrote note "${noteTitle}"`);
			} else {
				const filename = DataStore.newNoteWithContent(content, folder || '');
				console.log(`Web Clipper: Note "${noteTitle}" not found, created ${filename}`);
			}
			break;
		}

		case 'append': {
			const notes = DataStore.projectNoteByTitle(noteTitle, true, true);
			if (notes && notes.length > 0) {
				notes[0].appendParagraph(content, 'text');
				console.log(`Web Clipper: Appended to "${noteTitle}"`);
			} else {
				const filename = DataStore.newNoteWithContent(content, folder || '');
				console.log(`Web Clipper: Note "${noteTitle}" not found, created ${filename}`);
			}
			break;
		}

		case 'prepend': {
			const notes = DataStore.projectNoteByTitle(noteTitle, true, true);
			if (notes && notes.length > 0) {
				notes[0].prependParagraph(content, 'text');
				console.log(`Web Clipper: Prepended to "${noteTitle}"`);
			} else {
				const filename = DataStore.newNoteWithContent(content, folder || '');
				console.log(`Web Clipper: Note "${noteTitle}" not found, created ${filename}`);
			}
			break;
		}

		case 'append-daily': {
			const note = DataStore.calendarNoteByDateString(getTodayDateString());
			if (note) {
				note.appendParagraph(content, 'text');
				console.log('Web Clipper: Appended to daily note');
			}
			break;
		}

		case 'prepend-daily': {
			const note = DataStore.calendarNoteByDateString(getTodayDateString());
			if (note) {
				note.prependParagraph(content, 'text');
				console.log('Web Clipper: Prepended to daily note');
			}
			break;
		}

		default:
			console.log(`Web Clipper: Unknown behavior "${behavior}"`);
	}
}

module.exports = { clipFromClipboard };
