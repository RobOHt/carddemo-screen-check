package com.mechanicalorchard.data.representations.vsam;

import java.util.Objects;

/** The definition of a key-sequenced cluster: its name and where its primary key lies in a record. */
public final class VsamClusterDefinition {

    private final String name;
    private final String keyName;
    private final int keyOffset;
    private final int keyLength;

    private VsamClusterDefinition(String name, String keyName, int keyOffset, int keyLength) {
        this.name = name;
        this.keyName = keyName;
        this.keyOffset = keyOffset;
        this.keyLength = keyLength;
    }

    public static Builder builder(String name) {
        return new Builder(name);
    }

    public String name() {
        return name;
    }

    public String keyName() {
        return keyName;
    }

    public int keyOffset() {
        return keyOffset;
    }

    public int keyLength() {
        return keyLength;
    }

    public static final class Builder {
        private final String name;
        private String keyName;
        private int keyOffset = -1;
        private int keyLength = -1;

        private Builder(String name) {
            this.name = Objects.requireNonNull(name, "name");
        }

        public Builder primaryKey(String keyName, int offset, int length) {
            if (offset < 0 || length <= 0) {
                throw new IllegalArgumentException("key offset must be >= 0 and length > 0");
            }
            this.keyName = keyName;
            this.keyOffset = offset;
            this.keyLength = length;
            return this;
        }

        public VsamClusterDefinition build() {
            if (keyLength <= 0) {
                throw new IllegalStateException("a cluster needs a primary key");
            }
            return new VsamClusterDefinition(name, keyName, keyOffset, keyLength);
        }
    }
}
