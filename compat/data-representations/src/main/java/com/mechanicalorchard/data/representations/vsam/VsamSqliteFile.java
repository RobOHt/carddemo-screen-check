package com.mechanicalorchard.data.representations.vsam;

import com.mechanicalorchard.data.representations.common.DataRepresentationException;
import com.mechanicalorchard.data.representations.common.DuplicateKeyException;
import com.mechanicalorchard.data.representations.common.RecordNotFoundException;
import com.mechanicalorchard.data.representations.common.TableNotFoundException;
import io.github.roboht.carddemo.trace.FileRequest;
import io.github.roboht.carddemo.trace.FileRequestTrace;
import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.Arrays;

/**
 * One key-sequenced cluster in a SQLite database file, opened for input, input-output or output
 * (load). Records are whole byte arrays; the key is the bytes the cluster's definition names.
 * Keys are ordered by unsigned byte comparison, which is SQLite's blob order. Callers that need
 * another collating sequence (EBCDIC, for example) sort keys themselves, as CardDemo's screens do.
 *
 * <p>Sequential reads keep a position: {@link #startBegin()} places it before the first record,
 * {@link #startEnd()} after the last, and each {@link #read(ReadDirection)} moves it to the record
 * it returns, or returns null at the end in that direction.
 *
 * <p>Output (load) mode writes every record in one transaction that {@link #close()} commits, as a
 * VSAM load is complete only once the file is closed.
 *
 * <p>This is a stand-in written from how CardDemo's web module calls the class; see the module POM.
 */
public final class VsamSqliteFile implements AutoCloseable {

    private enum Mode {
        CLOSED("CLOSE"), INPUT("OPEN-INPUT"), IO("OPEN-IO"), OUTPUT("OPEN-OUTPUT");

        private final String request;

        Mode(String request) {
            this.request = request;
        }
    }

    private final String path;
    private Connection connection;
    private Mode mode = Mode.CLOSED;
    private String cluster;
    private String table;
    private int keyOffset;
    private int keyLength;

    /** The last key a sequential read returned; null right after a start. */
    private byte[] position;
    private boolean positionedAtEnd;

    public VsamSqliteFile(String path) {
        this.path = path;
    }

    public void open(String cluster) throws DataRepresentationException {
        openAs(cluster, Mode.INPUT);
    }

    public void openIO(String cluster) throws DataRepresentationException {
        openAs(cluster, Mode.IO);
    }

    public void openOutput(String cluster) throws DataRepresentationException {
        openAs(cluster, Mode.OUTPUT);
    }

    private void openAs(String name, Mode wanted) throws DataRepresentationException {
        if (mode != Mode.CLOSED) {
            throw new DataRepresentationException("file is already open");
        }
        cluster = name;
        try {
            connection = DriverManager.getConnection("jdbc:sqlite:" + path);
            VsamSqliteClusterAdmin.ensureCatalog(connection);
            try (PreparedStatement p = connection.prepareStatement(
                    "SELECT key_offset, key_length FROM " + VsamSqliteClusterAdmin.CATALOG + " WHERE name = ?")) {
                p.setString(1, name);
                try (ResultSet r = p.executeQuery()) {
                    if (!r.next()) {
                        closeConnection();
                        TableNotFoundException missing = new TableNotFoundException("cluster " + name + " is not defined in " + path);
                        report(wanted.request, null, null, null, failure(missing));
                        throw missing;
                    }
                    keyOffset = r.getInt(1);
                    keyLength = r.getInt(2);
                }
            }
            if (wanted == Mode.OUTPUT) {
                connection.setAutoCommit(false);
            }
        } catch (SQLException e) {
            closeConnection();
            report(wanted.request, null, null, null, failure(e));
            throw new DataRepresentationException("cannot open " + name + " in " + path, e);
        }
        table = VsamSqliteClusterAdmin.table(name);
        mode = wanted;
        position = null;
        positionedAtEnd = false;
        report(wanted.request, null, null, null, "OK");
    }

    /** The record with this key, or null when there is none. */
    public byte[] readAt(byte[] key) throws DataRepresentationException {
        requireOpen();
        try {
            byte[] record = select(key);
            report("READ", key, record, null, record == null ? "NOT-FOUND" : "OK");
            return record;
        } catch (SQLException e) {
            report("READ", key, null, null, failure(e));
            throw new DataRepresentationException("read failed", e);
        }
    }

    /** Adds a record; its key must not be on file. */
    public void write(byte[] record) throws DataRepresentationException {
        requireWritable();
        byte[] key = keyOf(record);
        try (PreparedStatement p = connection.prepareStatement("INSERT INTO " + table + " (k, rec) VALUES (?, ?)")) {
            p.setBytes(1, key);
            p.setBytes(2, record);
            p.executeUpdate();
            report("WRITE", key, record, null, "OK");
        } catch (SQLException e) {
            if (isConstraintViolation(e)) {
                report("WRITE", key, record, beforeImage(key), "DUPLICATE");
                throw new DuplicateKeyException("a record with this key is already on file", e);
            }
            report("WRITE", key, record, null, failure(e));
            throw new DataRepresentationException("write failed", e);
        }
    }

    /** Replaces the record that has the same key. */
    public void rewrite(byte[] record) throws DataRepresentationException {
        requireWritable();
        byte[] key = keyOf(record);
        byte[] before = beforeImage(key);
        try (PreparedStatement p = connection.prepareStatement("UPDATE " + table + " SET rec = ? WHERE k = ?")) {
            p.setBytes(1, record);
            p.setBytes(2, key);
            if (p.executeUpdate() == 0) {
                report("REWRITE", key, record, null, "NOT-FOUND");
                throw new RecordNotFoundException("no record has this key");
            }
            report("REWRITE", key, record, before, "OK");
        } catch (SQLException e) {
            report("REWRITE", key, record, before, failure(e));
            throw new DataRepresentationException("rewrite failed", e);
        }
    }

    /** Deletes the record with this key. */
    public void delete(byte[] key) throws DataRepresentationException {
        requireWritable();
        byte[] before = beforeImage(key);
        try (PreparedStatement p = connection.prepareStatement("DELETE FROM " + table + " WHERE k = ?")) {
            p.setBytes(1, key);
            if (p.executeUpdate() == 0) {
                report("DELETE", key, null, null, "NOT-FOUND");
                throw new RecordNotFoundException("no record has this key");
            }
            report("DELETE", key, null, before, "OK");
        } catch (SQLException e) {
            report("DELETE", key, null, before, failure(e));
            throw new DataRepresentationException("delete failed", e);
        }
    }

    /** Positions before the first record. */
    public void startBegin() throws DataRepresentationException {
        requireOpen();
        position = null;
        positionedAtEnd = false;
        report("START-BEGIN", null, null, null, "OK");
    }

    /** Positions after the last record. */
    public void startEnd() throws DataRepresentationException {
        requireOpen();
        position = null;
        positionedAtEnd = true;
        report("START-END", null, null, null, "OK");
    }

    /** The next record in the direction, or null when there is none. */
    public byte[] read(ReadDirection direction) throws DataRepresentationException {
        requireOpen();
        String request = direction == ReadDirection.NEXT ? "READ-NEXT" : "READ-PREV";
        boolean bounded = position != null;
        String sql;
        if (direction == ReadDirection.NEXT) {
            if (!bounded && positionedAtEnd) {
                report(request, null, null, null, "END");
                return null;
            }
            sql = "SELECT k, rec FROM " + table + (bounded ? " WHERE k > ?" : "") + " ORDER BY k ASC LIMIT 1";
        } else {
            if (!bounded && !positionedAtEnd) {
                report(request, null, null, null, "END");
                return null;
            }
            sql = "SELECT k, rec FROM " + table + (bounded ? " WHERE k < ?" : "") + " ORDER BY k DESC LIMIT 1";
        }
        try (PreparedStatement p = connection.prepareStatement(sql)) {
            if (bounded) {
                p.setBytes(1, position);
            }
            try (ResultSet r = p.executeQuery()) {
                if (!r.next()) {
                    report(request, null, null, null, "END");
                    return null;
                }
                position = r.getBytes(1);
                byte[] record = r.getBytes(2);
                report(request, position, record, null, "OK");
                return record;
            }
        } catch (SQLException e) {
            report(request, position, null, null, failure(e));
            throw new DataRepresentationException("sequential read failed", e);
        }
    }

    private byte[] select(byte[] key) throws SQLException {
        try (PreparedStatement p = connection.prepareStatement("SELECT rec FROM " + table + " WHERE k = ?")) {
            p.setBytes(1, key);
            try (ResultSet r = p.executeQuery()) {
                return r.next() ? r.getBytes(1) : null;
            }
        }
    }

    /** The record on file under the key, fetched only while someone listens to the trace. */
    private byte[] beforeImage(byte[] key) {
        if (!FileRequestTrace.active()) {
            return null;
        }
        try {
            return select(key);
        } catch (SQLException e) {
            return null;
        }
    }

    private byte[] keyOf(byte[] record) throws DataRepresentationException {
        if (record == null || record.length < keyOffset + keyLength) {
            throw new DataRepresentationException("record is shorter than its key");
        }
        return Arrays.copyOfRange(record, keyOffset, keyOffset + keyLength);
    }

    private static boolean isConstraintViolation(SQLException e) {
        return (e.getErrorCode() & 0xFF) == 19;
    }

    private void requireOpen() throws DataRepresentationException {
        if (mode == Mode.CLOSED) {
            throw new DataRepresentationException("file is not open");
        }
    }

    private void requireWritable() throws DataRepresentationException {
        requireOpen();
        if (mode == Mode.INPUT) {
            throw new DataRepresentationException("file is open for input only");
        }
    }

    private void report(String request, byte[] key, byte[] record, byte[] before, String outcome) {
        if (FileRequestTrace.active()) {
            FileRequestTrace.report(new FileRequest(path, cluster, request, copy(key), copy(record), copy(before), outcome));
        }
    }

    private static byte[] copy(byte[] bytes) {
        return bytes == null ? null : bytes.clone();
    }

    private static String failure(Exception e) {
        return "ERROR: " + e.getMessage();
    }

    private void closeConnection() {
        if (connection != null) {
            try {
                connection.close();
            } catch (SQLException ignored) {
                // nothing more to release
            }
            connection = null;
        }
    }

    /**
     * Closes the file. A load (output mode) is committed here; if that fails the records are not
     * kept, and the failure is thrown, since a load that did not complete must not look complete.
     */
    @Override
    public void close() {
        Mode was = mode;
        mode = Mode.CLOSED;
        try {
            if (was == Mode.OUTPUT && connection != null) {
                try {
                    connection.commit();
                } catch (SQLException e) {
                    try {
                        connection.rollback();
                    } catch (SQLException ignored) {
                        // the commit failure is the one reported
                    }
                    report("CLOSE", null, null, null, failure(e));
                    throw new IllegalStateException("the load of " + cluster + " could not be committed", e);
                }
            }
            if (was != Mode.CLOSED) {
                report("CLOSE", null, null, null, "OK");
            }
        } finally {
            closeConnection();
        }
    }
}
