package es.meseta.ventas;

import java.io.IOException;

import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

/** Añade a todas las respuestas de la API las cabeceras de seguridad que pide ZAP. */
@Component
public class CabecerasSeguridad extends OncePerRequestFilter {

    @Override
    protected void doFilterInternal(HttpServletRequest peticion, HttpServletResponse respuesta, FilterChain cadena)
            throws ServletException, IOException {
        respuesta.setHeader("X-Content-Type-Options", "nosniff");
        respuesta.setHeader("Cross-Origin-Resource-Policy", "same-origin");
        respuesta.setHeader("Cache-Control", "no-store");
        cadena.doFilter(peticion, respuesta);
    }
}
