package com.vanhuy.api_gateway.dto;

public class ValidTokenResponse {
    private boolean valid;

    // Constructeur par defaut requis pour la serialisation.
    public ValidTokenResponse() {}

    public ValidTokenResponse(Boolean valid) {
        this.valid = valid;
    }

    public boolean isValid() {
        return valid;
    }

    public void setValid(boolean valid) {
        this.valid = valid;
    }
}
