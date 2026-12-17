package com.mechanicalorchard.data.representations.common;

/** The cluster named on open is not defined in the database file. */
public class TableNotFoundException extends DataRepresentationException {

    public TableNotFoundException(String message) {
        super(message);
    }
}
