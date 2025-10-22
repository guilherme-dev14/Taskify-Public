package com.taskifyApplication.service;

import lombok.RequiredArgsConstructor;
import org.springframework.context.MessageSource;
import org.springframework.context.i18n.LocaleContextHolder;
import org.springframework.stereotype.Service;

import java.util.Locale;

@Service
@RequiredArgsConstructor
public class MessageService {

    private final MessageSource messageSource;

    /**
     * Get localized message based on the current locale
     * @param key Message key from properties file
     * @return Localized message
     */
    public String getMessage(String key) {
        return getMessage(key, (Object[]) null);
    }

    /**
     * Get localized message with parameters
     * @param key Message key from properties file
     * @param params Parameters to replace in the message
     * @return Localized message with replaced parameters
     */
    public String getMessage(String key, Object... params) {
        try {
            Locale locale = LocaleContextHolder.getLocale();
            return messageSource.getMessage(key, params, locale);
        } catch (Exception e) {
            // Fallback to key if message not found
            return key;
        }
    }

    /**
     * Get message for a specific locale
     * @param key Message key
     * @param locale Specific locale
     * @param params Parameters
     * @return Localized message
     */
    public String getMessage(String key, Locale locale, Object... params) {
        try {
            return messageSource.getMessage(key, params, locale);
        } catch (Exception e) {
            return key;
        }
    }
}
