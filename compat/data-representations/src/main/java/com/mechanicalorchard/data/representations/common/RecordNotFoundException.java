package com.mechanicalorchard.data.representations.common;

/** A rewrite or delete named a key that no record has. */
public class RecordNotFoundException extends DataRepresentationException {

    public RecordNotFoundException(String message) {
        super(message);
    }
}
