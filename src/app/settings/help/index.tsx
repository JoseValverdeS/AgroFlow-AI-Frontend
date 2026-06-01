import { useState } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Screen } from '@/components/ui/Screen';
import { Header } from '@/components/layout/Header';
import { Button } from '@/components/ui/Button';
import { useTheme } from '@/theme/useTheme';
import { textStyle } from '@/theme';

interface FAQ {
  q: string;
  a: string;
}

const FAQS: FAQ[] = [
  {
    q: '¿Cómo agrego una nueva parcela?',
    a: 'Andá a Fincas → tu finca → "Nueva parcela". Vas a poder ponerle nombre, cultivo, dimensiones y umbrales por defecto del cultivo elegido.',
  },
  {
    q: '¿Por qué no veo lecturas de un sensor?',
    a: 'Verificá que el sensor esté vinculado a la parcela en Dispositivos. Si está vinculado pero no llega data, revisá la cobertura del gateway y la batería del sensor.',
  },
  {
    q: '¿Cómo funciona el modo offline?',
    a: 'La app guarda las últimas lecturas y muestra un banner "Sin conexión" cuando no puede llegar al servidor. Las acciones quedan en cola y se envían al recuperar conexión.',
  },
  {
    q: '¿Puedo invitar a un técnico a mi finca?',
    a: 'En la próxima versión vas a poder invitar usuarios con rol de Técnico desde Mi cuenta. Hoy las cuentas están limitadas a un solo usuario.',
  },
  {
    q: '¿Cómo desactivo las alertas de un sensor que falla?',
    a: 'En la pantalla de la parcela, abrí el editor de umbrales y silenciá la métrica afectada hasta que el sensor se restablezca.',
  },
];

/**
 * Centro de ayuda — FAQs colapsables y atajos de contacto.
 *
 * Las respuestas viven en este archivo para que funcionen offline. Cuando
 * exista CMS, hidratar `FAQS` desde una API y dejar la lógica acordeón
 * intacta.
 */
export default function HelpScreen() {
  const { theme } = useTheme();
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  return (
    <Screen
      header={<Header title="Centro de ayuda" subtitle="Preguntas frecuentes" showBack />}
      safeArea={['left', 'right', 'bottom']}
      padded={false}
      testID="help-screen"
    >
      <ScrollView contentContainerStyle={styles.scroll}>
        <View
          style={{
            backgroundColor: theme.colors.bg.surface,
            borderRadius: theme.radius.md,
            borderWidth: StyleSheet.hairlineWidth,
            borderColor: theme.colors.border.subtle,
            overflow: 'hidden',
            marginBottom: theme.spacing.space4,
          }}
        >
          {FAQS.map((faq, idx) => {
            const open = openIdx === idx;
            return (
              <View
                key={idx}
                style={
                  idx < FAQS.length - 1
                    ? {
                        borderBottomColor: theme.colors.border.subtle,
                        borderBottomWidth: StyleSheet.hairlineWidth,
                      }
                    : undefined
                }
              >
                <Pressable
                  onPress={() => setOpenIdx(open ? null : idx)}
                  accessibilityRole="button"
                  accessibilityState={{ expanded: open }}
                  testID={`faq-toggle-${idx}`}
                  style={({ pressed }) => [
                    styles.faqHead,
                    pressed && { backgroundColor: theme.colors.bg.muted },
                  ]}
                >
                  <Text
                    style={[
                      textStyle(theme.typography.bodyEmphasis),
                      { color: theme.colors.text.primary, flex: 1 },
                    ]}
                  >
                    {faq.q}
                  </Text>
                  <Feather
                    name={open ? 'chevron-up' : 'chevron-down'}
                    size={20}
                    color={theme.colors.text.tertiary}
                  />
                </Pressable>
                {open ? (
                  <View
                    style={{
                      paddingHorizontal: 16,
                      paddingBottom: 12,
                    }}
                  >
                    <Text
                      style={[
                        textStyle(theme.typography.footnote),
                        { color: theme.colors.text.secondary },
                      ]}
                    >
                      {faq.a}
                    </Text>
                  </View>
                ) : null}
              </View>
            );
          })}
        </View>

        <Text
          style={[
            textStyle(theme.typography.caption),
            {
              color: theme.colors.text.tertiary,
              marginBottom: 8,
              paddingHorizontal: 4,
              letterSpacing: 0.6,
            },
          ]}
        >
          ¿NECESITÁS MÁS AYUDA?
        </Text>
        <View style={{ gap: theme.spacing.space2 }}>
          <Button
            label="Escribir a soporte"
            onPress={() => Linking.openURL('mailto:soporte@agroflow.ai')}
            variant="primary"
            fullWidth
            testID="help-contact-button"
          />
          <Button
            label="Visitar la documentación"
            onPress={() =>
              Linking.openURL('https://github.com/NebulaEngineer1/AgroFlow-AI')
            }
            variant="secondary"
            fullWidth
            testID="help-docs-button"
          />
        </View>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: 16, paddingBottom: 48 },
  faqHead: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    minHeight: 56,
  },
});
