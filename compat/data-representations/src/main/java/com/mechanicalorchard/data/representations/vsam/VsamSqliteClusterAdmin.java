package com.mechanicalorchard.data.representations.vsam;

import com.mechanicalorchard.data.representations.common.DataRepresentationException;
import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;

/**
 * Defines and deletes key-sequenced clusters in one SQLite database file. Each cluster is one
 * table holding whole fixed-length records as blobs, keyed by the bytes of the primary key, plus
 * one row in a catalog table that records where the key lies in a record.
 */
public final class VsamSqliteClusterAdmin implements AutoCloseable {

    static final String CATALOG = "vsam_cluster_catalog";

    private final Connection connection;

    private VsamSqliteClusterAdmin(Connection connection) {
        this.connection = connection;
    }

    /** Opens the database file, creating it when it is not there. */
    public static VsamSqliteClusterAdmin open(String path) throws DataRepresentationException {
        try {
            Connection connection = DriverManager.getConnection("jdbc:sqlite:" + path);
            ensureCatalog(connection);
            return new VsamSqliteClusterAdmin(connection);
        } catch (SQLException e) {
            throw new DataRepresentationException("cannot open " + path, e);
        }
    }

    static void ensureCatalog(Connection connection) throws SQLException {
        try (Statement s = connection.createStatement()) {
            s.executeUpdate("CREATE TABLE IF NOT EXISTS " + CATALOG
                    + " (name TEXT PRIMARY KEY, key_name TEXT, key_offset INTEGER NOT NULL, key_length INTEGER NOT NULL)");
        }
    }

    static String table(String cluster) {
        return "\"vsam_" + cluster.replace("\"", "\"\"") + "\"";
    }

    public boolean clusterExists(String name) throws DataRepresentationException {
        try (PreparedStatement p = connection.prepareStatement("SELECT 1 FROM " + CATALOG + " WHERE name = ?")) {
            p.setString(1, name);
            try (ResultSet r = p.executeQuery()) {
                return r.next();
            }
        } catch (SQLException e) {
            throw new DataRepresentationException("cannot look up cluster " + name, e);
        }
    }

    public void defineCluster(VsamClusterDefinition definition) throws DataRepresentationException {
        try {
            connection.setAutoCommit(false);
            try (Statement s = connection.createStatement()) {
                s.executeUpdate("CREATE TABLE " + table(definition.name())
                        + " (k BLOB PRIMARY KEY, rec BLOB NOT NULL) WITHOUT ROWID");
            }
            try (PreparedStatement p = connection.prepareStatement(
                    "INSERT INTO " + CATALOG + " (name, key_name, key_offset, key_length) VALUES (?, ?, ?, ?)")) {
                p.setString(1, definition.name());
                p.setString(2, definition.keyName());
                p.setInt(3, definition.keyOffset());
                p.setInt(4, definition.keyLength());
                p.executeUpdate();
            }
            connection.commit();
        } catch (SQLException e) {
            rollbackQuietly();
            throw new DataRepresentationException("cannot define cluster " + definition.name(), e);
        } finally {
            autoCommitQuietly();
        }
    }

    public void deleteCluster(String name) throws DataRepresentationException {
        try {
            connection.setAutoCommit(false);
            try (Statement s = connection.createStatement()) {
                s.executeUpdate("DROP TABLE IF EXISTS " + table(name));
            }
            try (PreparedStatement p = connection.prepareStatement("DELETE FROM " + CATALOG + " WHERE name = ?")) {
                p.setString(1, name);
                p.executeUpdate();
            }
            connection.commit();
        } catch (SQLException e) {
            rollbackQuietly();
            throw new DataRepresentationException("cannot delete cluster " + name, e);
        } finally {
            autoCommitQuietly();
        }
    }

    private void rollbackQuietly() {
        try {
            connection.rollback();
        } catch (SQLException ignored) {
            // the original failure is the one reported
        }
    }

    private void autoCommitQuietly() {
        try {
            connection.setAutoCommit(true);
        } catch (SQLException ignored) {
            // the connection is closed by close()
        }
    }

    @Override
    public void close() {
        try {
            connection.close();
        } catch (SQLException ignored) {
            // nothing more to release
        }
    }
}
