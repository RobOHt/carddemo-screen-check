package com.mechanicalorchard.data.representations.common;

/** A write named a key that a record already has. */
public class DuplicateKeyException extends DataRepresentationException {

    public DuplicateKeyException(String message, Throwable cause) {
        super(message, cause);
    }
}
