package io.github.roboht.carddemo.trace;

/**
 * One request the screens made of the record store, as the stand-in carried it out.
 *
 * @param path the database file the cluster lives in
 * @param cluster the cluster (the original's VSAM file), for example {@code USRSEC}
 * @param operation {@code OPEN-INPUT}, {@code OPEN-IO}, {@code OPEN-OUTPUT}, {@code READ},
 *     {@code WRITE}, {@code REWRITE}, {@code DELETE}, {@code START-BEGIN}, {@code START-END},
 *     {@code READ-NEXT}, {@code READ-PREV} or {@code CLOSE}
 * @param key the key the request named or reached; null when it named none
 * @param record the record read or written; null when there is none
 * @param before the record a rewrite or delete replaced, or the record a refused write collided
 *     with; null otherwise
 * @param outcome {@code OK}, {@code NOT-FOUND}, {@code DUPLICATE}, {@code END} or
 *     {@code ERROR: <message>}
 */
public record FileRequest(String path, String cluster, String operation, byte[] key, byte[] record, byte[] before,
        String outcome) {}
