import { useAuth } from '@/context/AuthContext';
import { Colors, Radii, Shadows } from '@/theme';
import { Ionicons } from '@expo/vector-icons';
import { Link, usePathname, useRouter } from 'expo-router';
import React from 'react';
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';

export function AppHeader() {
  const pathname = usePathname();
  const router = useRouter();
  const { width } = useWindowDimensions();
  const isMobile = width < 680;
  const { user, isAdmin, fullName, signOut } = useAuth();

  const handleSignOut = async () => {
    await signOut();
    router.replace('/');
  };

  const firstName = fullName ? fullName.trim().split(' ')[0] : 'Cuenta';

  return (
    <View style={[styles.wrapper, isMobile && styles.wrapperMobile]}>
      <View style={[styles.inner, isMobile && styles.innerMobile]}>
        {/* Fila 1 en móvil: Marca a la izquierda + usuario/auth a la derecha */}
        <View style={[styles.brandRow, isMobile && styles.brandRowMobile]}>
          <Link href="/" asChild>
            <Pressable style={styles.brand}>
              <View style={styles.brandMark}>
                <Ionicons name="sparkles" size={16} color="#FFFFFF" />
              </View>
              <View>
                <Text style={styles.brandName}>Hogaria</Text>
                <Text style={styles.brandSub}>Lima, Perú</Text>
              </View>
            </Pressable>
          </Link>

          {isMobile && user ? (
            <View style={styles.mobileUserGroup}>
              <View style={styles.userPill}>
                <Ionicons name="person-circle-outline" size={17} color={Colors.primary} />
                <Text style={styles.userPillText} numberOfLines={1}>
                  {firstName}
                </Text>
              </View>
              <Pressable style={styles.logoutBtn} onPress={handleSignOut}>
                <Ionicons name="log-out-outline" size={16} color={Colors.muted} />
              </Pressable>
            </View>
          ) : null}

          {isMobile && !user ? (
            <View style={styles.mobileAuthGroup}>
              <Link href="/auth?mode=login" asChild>
                <Pressable style={styles.mobileLoginBtn}>
                  <Text style={styles.mobileLoginText}>Ingresar</Text>
                </Pressable>
              </Link>
              <Link href="/auth?mode=register" asChild>
                <Pressable style={styles.registerBtn}>
                  <Text style={styles.registerBtnText}>Registrarse</Text>
                </Pressable>
              </Link>
            </View>
          ) : null}
        </View>

        {/* Navegación principal */}
        {isMobile ? (
          user ? (
            <View style={styles.mobileNavRow}>
              <Link href="/" asChild>
                <Pressable
                  style={StyleSheet.flatten([
                    styles.mobileNavBtn,
                    pathname === '/' && styles.navBtnActive,
                  ])}
                >
                  <Ionicons
                    name="search-outline"
                    size={15}
                    color={pathname === '/' ? Colors.primary : Colors.muted}
                  />
                  <Text
                    style={[styles.navText, pathname === '/' && styles.navTextActive]}
                  >
                    Explorar
                  </Text>
                </Pressable>
              </Link>

              <Link href="/register-worker" asChild>
                <Pressable
                  style={StyleSheet.flatten([
                    styles.mobileNavBtn,
                    pathname.startsWith('/register-worker') && styles.navBtnActive,
                  ])}
                >
                  <Ionicons
                    name="briefcase-outline"
                    size={15}
                    color={
                      pathname.startsWith('/register-worker')
                        ? Colors.primary
                        : Colors.muted
                    }
                  />
                  <Text
                    style={[
                      styles.navText,
                      pathname.startsWith('/register-worker') && styles.navTextActive,
                    ]}
                  >
                    Trabajar
                  </Text>
                </Pressable>
              </Link>

              {isAdmin ? (
                <Link href="/admin" asChild>
                  <Pressable
                    style={StyleSheet.flatten([
                      styles.mobileNavBtn,
                      pathname.startsWith('/admin') && styles.navBtnActive,
                    ])}
                  >
                    <Ionicons
                      name="settings-outline"
                      size={15}
                      color={
                        pathname.startsWith('/admin') ? Colors.primary : Colors.muted
                      }
                    />
                    <Text
                      style={[
                        styles.navText,
                        pathname.startsWith('/admin') && styles.navTextActive,
                      ]}
                    >
                      Admin
                    </Text>
                  </Pressable>
                </Link>
              ) : null}
            </View>
          ) : null
        ) : (
          <View style={styles.actionsRow}>
            <Link href="/" asChild>
              <Pressable
                style={StyleSheet.flatten([
                  styles.navBtn,
                  pathname === '/' && styles.navBtnActive,
                ])}
              >
                <Ionicons
                  name="search-outline"
                  size={16}
                  color={pathname === '/' ? Colors.primary : Colors.muted}
                />
                <Text
                  style={[styles.navText, pathname === '/' && styles.navTextActive]}
                >
                  Explorar
                </Text>
              </Pressable>
            </Link>

            {user ? (
              <>
                <Link href="/register-worker" asChild>
                  <Pressable
                    style={StyleSheet.flatten([
                      styles.navBtn,
                      pathname.startsWith('/register-worker') && styles.navBtnActive,
                    ])}
                  >
                    <Ionicons
                      name="briefcase-outline"
                      size={16}
                      color={
                        pathname.startsWith('/register-worker')
                          ? Colors.primary
                          : Colors.muted
                      }
                    />
                    <Text
                      style={[
                        styles.navText,
                        pathname.startsWith('/register-worker') && styles.navTextActive,
                      ]}
                    >
                      Trabajar
                    </Text>
                  </Pressable>
                </Link>

                {isAdmin ? (
                  <Link href="/admin" asChild>
                    <Pressable
                      style={StyleSheet.flatten([
                        styles.navBtn,
                        pathname.startsWith('/admin') && styles.navBtnActive,
                      ])}
                    >
                      <Ionicons
                        name="settings-outline"
                        size={16}
                        color={
                          pathname.startsWith('/admin') ? Colors.primary : Colors.muted
                        }
                      />
                      <Text
                        style={[
                          styles.navText,
                          pathname.startsWith('/admin') && styles.navTextActive,
                        ]}
                      >
                        Admin
                      </Text>
                    </Pressable>
                  </Link>
                ) : null}

                <View style={styles.userDivider} />

                <View style={styles.userPill}>
                  <Ionicons name="person-circle-outline" size={18} color={Colors.primary} />
                  <Text style={styles.userPillText} numberOfLines={1}>
                    {firstName}
                  </Text>
                </View>

                <Pressable style={styles.logoutBtn} onPress={handleSignOut}>
                  <Ionicons name="log-out-outline" size={16} color={Colors.muted} />
                  <Text style={styles.logoutText}>Salir</Text>
                </Pressable>
              </>
            ) : (
              <>
                <Link href="/auth?mode=login" asChild>
                  <Pressable
                    style={StyleSheet.flatten([
                      styles.navBtn,
                      pathname.startsWith('/auth') && styles.navBtnActive,
                    ])}
                  >
                    <Ionicons
                      name="log-in-outline"
                      size={16}
                      color={pathname.startsWith('/auth') ? Colors.primary : Colors.muted}
                    />
                    <Text
                      style={[
                        styles.navText,
                        pathname.startsWith('/auth') && styles.navTextActive,
                      ]}
                    >
                      Iniciar sesión
                    </Text>
                  </Pressable>
                </Link>

                <Link href="/auth?mode=register" asChild>
                  <Pressable style={styles.registerBtn}>
                    <Text style={styles.registerBtnText}>Registrarse</Text>
                  </Pressable>
                </Link>
              </>
            )}
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: Colors.line,
    paddingVertical: 12,
    paddingHorizontal: 20,
  },
  wrapperMobile: {
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  inner: {
    width: '100%',
    maxWidth: 1140,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 14,
  },
  innerMobile: {
    flexDirection: 'column',
    alignItems: 'stretch',
    gap: 10,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  brandRowMobile: {
    width: '100%',
    justifyContent: 'space-between',
    gap: 8,
  },
  brand: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },
  brandMark: {
    width: 34,
    height: 34,
    borderRadius: 11,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    ...Shadows.primary,
  },
  brandName: {
    fontSize: 17,
    fontWeight: '800',
    color: Colors.ink,
    letterSpacing: -0.3,
  },
  brandSub: {
    fontSize: 10.5,
    color: Colors.muted,
    fontWeight: '600',
    marginTop: -1,
  },
  mobileUserGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  mobileAuthGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  mobileLoginBtn: {
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: Radii.sm,
    backgroundColor: Colors.bg,
    borderWidth: 1,
    borderColor: Colors.line,
  },
  mobileLoginText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: Colors.ink,
  },
  mobileNavRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    width: '100%',
  },
  mobileNavBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 8,
    paddingHorizontal: 8,
    borderRadius: Radii.sm,
    backgroundColor: Colors.bg,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  navBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: Radii.sm,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  navBtnActive: {
    backgroundColor: Colors.soft,
    borderColor: Colors.linePurple,
  },
  navText: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.muted,
  },
  navTextActive: {
    color: Colors.primary,
    fontWeight: '700',
  },
  registerBtn: {
    backgroundColor: Colors.primary,
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: Radii.sm,
  },
  registerBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  userDivider: {
    width: 1,
    height: 20,
    backgroundColor: Colors.line,
    marginHorizontal: 2,
  },
  userPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: Colors.bg,
    borderWidth: 1,
    borderColor: Colors.line,
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderRadius: Radii.pill,
    maxWidth: 120,
  },
  userPillText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.ink,
  },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 7,
    borderRadius: 10,
    backgroundColor: Colors.bg,
  },
  logoutText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: Colors.muted,
  },
});
