import {
    DeleteObjectCommand,
    DeleteObjectsCommand,
    GetObjectCommand,
    ListObjectVersionsCommand,
    PutObjectCommand,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { BUCKET_NAME, client } from "../config/s3.js";

const SIGNED_URL_EXPIRY_SECONDS = 36000; // 10 hours

/**
 * Uploads a file buffer to S3-compatible object storage under the specified key.
 */
export const uploadToStorage = async (fileBuffer, key, mimeType) => {
    const command = new PutObjectCommand({
        Bucket: BUCKET_NAME,
        Key: key,
        Body: fileBuffer,
        ContentType: mimeType,
    });

    await client.send(command);
    return { s3Key: key };
};

/**
 * Generates a temporary presigned GET URL for previewing or downloading a private object.
 */
export const getSignedFileUrl = async (key) => {
    const command = new GetObjectCommand({
        Bucket: BUCKET_NAME,
        Key: key,
    });

    return await getSignedUrl(client, command, { expiresIn: SIGNED_URL_EXPIRY_SECONDS });
};

/**
 * Permanently deletes an object (including all versions/delete markers if versioning is enabled).
 */
export const deleteFromStorage = async (key) => {
    if (!key) return;

    try {
        const { Versions = [], DeleteMarkers = [] } = await client.send(
            new ListObjectVersionsCommand({ Bucket: BUCKET_NAME, Prefix: key })
        );

        const objectsToDelete = [...Versions, ...DeleteMarkers]
            .filter((entry) => entry.Key === key)
            .map(({ Key, VersionId }) => ({ Key, VersionId }));

        if (objectsToDelete.length > 0) {
            await client.send(
                new DeleteObjectsCommand({
                    Bucket: BUCKET_NAME,
                    Delete: { Objects: objectsToDelete },
                })
            );
        } else {
            await client.send(new DeleteObjectCommand({ Bucket: BUCKET_NAME, Key: key }));
        }
    } catch {
        // Fallback for S3-compatible providers where object versioning APIs are disabled
        try {
            await client.send(new DeleteObjectCommand({ Bucket: BUCKET_NAME, Key: key }));
        } catch (fallbackErr) {
            console.error("[Storage Delete Error]:", fallbackErr.message);
            throw fallbackErr;
        }
    }
};

/**
 * Permanently deletes multiple object keys in parallel.
 */
export const deleteMultipleFromStorage = async (keys) => {
    if (!keys?.length) return;
    await Promise.all(keys.map(deleteFromStorage));
};
