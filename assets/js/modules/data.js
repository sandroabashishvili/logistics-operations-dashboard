export async function loadRawData() {
  const response = await fetch("./data/mock_operations.json");
  if (!response.ok) {
    throw new Error(`Demodaten konnten nicht geladen werden: ${response.status}`);
  }
  return response.json();
}
