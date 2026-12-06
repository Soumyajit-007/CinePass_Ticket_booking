const { Storage } = require('@google-cloud/storage');
const crypto = require('crypto');

const storage = new Storage();
const extensions = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };

function getBucket() {
  const name = process.env.GCS_BUCKET_NAME;
  if (!name) throw new Error('GCS_BUCKET_NAME must be configured');
  return storage.bucket(name);
}

async function saveProfileImage(userId, file) {
  if (!file?.buffer || !extensions[file.mimetype]) throw new Error('Unsupported profile image');
  const objectName = `profile-images/${userId}/${crypto.randomUUID()}.${extensions[file.mimetype]}`;
  await saveImageObject(objectName, userId, file);
  return objectName;
}

async function saveMoviePoster(movieId, file) {
  if (!file?.buffer || !extensions[file.mimetype]) throw new Error('Unsupported poster image');
  const objectName = `movie-posters/${movieId}/${crypto.randomUUID()}.${extensions[file.mimetype]}`;
  await saveImageObject(objectName, movieId, file);
  return objectName;
}

async function saveImageObject(objectName, ownerId, file) {
  const object = getBucket().file(objectName);
  await object.save(file.buffer, {
    resumable: false,
    validation: 'crc32c',
    metadata: {
      contentType: file.mimetype,
      cacheControl: 'private, max-age=300',
      metadata: { ownerId: String(ownerId) }
    }
  });
}

async function readProfileImage(objectName, userId) {
  const prefix = `profile-images/${userId}/`;
  if (!objectName?.startsWith(prefix)) throw new Error('Invalid profile image reference');
  const object = getBucket().file(objectName);
  const [metadata] = await object.getMetadata();
  const [buffer] = await object.download();
  return { buffer, contentType: metadata.contentType || 'application/octet-stream' };
}

async function deleteProfileImage(objectName, userId) {
  if (!objectName?.startsWith(`profile-images/${userId}/`)) return;
  await getBucket().file(objectName).delete({ ignoreNotFound: true });
}

async function readMoviePoster(objectName, movieId) {
  const prefix = `movie-posters/${movieId}/`;
  if (!objectName?.startsWith(prefix)) throw new Error('Invalid movie poster reference');
  const object = getBucket().file(objectName);
  const [metadata] = await object.getMetadata();
  const [buffer] = await object.download();
  return { buffer, contentType: metadata.contentType || 'application/octet-stream' };
}

async function deleteMoviePoster(objectName, movieId) {
  if (!objectName?.startsWith(`movie-posters/${movieId}/`)) return;
  await getBucket().file(objectName).delete({ ignoreNotFound: true });
}

module.exports = { saveProfileImage, readProfileImage, deleteProfileImage, saveMoviePoster, readMoviePoster, deleteMoviePoster };
