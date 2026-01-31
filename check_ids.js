
const fs = require('fs');
const content = fs.readFileSync('c:/Users/Asus/Desktop/SiteUnpackRun/client/src/data/questions.ts', 'utf8');
const matches = content.match(/"id":\s*(\d+)/g);
if (matches) {
    const ids = matches.map(m => m.match(/\d+/)[0]);
    const counts = {};
    ids.forEach(id => {
        counts[id] = (counts[id] || 0) + 1;
    });
    const duplicates = Object.keys(counts).filter(id => counts[id] > 1);
    if (duplicates.length > 0) {
        console.log('Duplicate IDs found:');
        duplicates.forEach(id => console.log(`ID ${id}: ${counts[id]} occurrences`));
    } else {
        console.log('No duplicate IDs found.');
    }
} else {
    console.log('No IDs found.');
}
