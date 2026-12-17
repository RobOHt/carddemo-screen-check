package com.mechanicalorchard.data.representations.common;

/** A request on a record file that the store could not carry out. Stand-in, see the module POM. */
public class DataRepresentationException extends Exception {

    public DataRepresentationException(String message) {
        super(message);
    }

    public DataRepresentationException(String message, Throwable cause) {
        super(message, cause);
    }
}
