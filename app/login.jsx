
import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  SafeAreaView,
  Image,
  ScrollView,
  StatusBar,
  KeyboardAvoidingView,
  Keyboard,
  Platform,
} from 'react-native';

import { useRouter } from 'expo-router';
import { Smartphone, Shield, ChevronRight } from 'lucide-react-native';

export default function LoginScreen() {
  const [phoneNumber, setPhoneNumber] = useState('');
  const [phoneError, setPhoneError] = useState('');
  const [isFocused, setIsFocused] = useState(false);
  const [keyboardVisible, setKeyboardVisible] = useState(false);

  const router = useRouter();
  const scrollViewRef = useRef(null);

  // Keyboard visibility handling
  useEffect(() => {
    const showEvent =
      Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';

    const hideEvent =
      Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';

    const showSubscription = Keyboard.addListener(showEvent, () => {
      setKeyboardVisible(true);

      // Move content up so the Continue button is accessible
      setTimeout(() => {
        scrollViewRef.current?.scrollToEnd({
          animated: true,
        });
      }, 150);
    });

    const hideSubscription = Keyboard.addListener(hideEvent, () => {
      setKeyboardVisible(false);
    });

    return () => {
      showSubscription.remove();
      hideSubscription.remove();
    };
  }, []);

  // Mobile number validation
  const validatePhoneNumber = (number) => {
    const phoneRegex = /^[6-9]\d{9}$/;
    return phoneRegex.test(number);
  };

  // Continue to OTP screen
  const handleContinue = () => {
    Keyboard.dismiss();

    if (!validatePhoneNumber(phoneNumber)) {
      setPhoneError('Please enter a valid 10-digit mobile number');
      return;
    }

    router.push({
      pathname: '/otp',
      params: {
        mobile: phoneNumber,
      },
    });
  };

  // Handle mobile number input
  const handleChange = (text) => {
    const cleanedNumber = text.replace(/[^0-9]/g, '').slice(0, 10);

    setPhoneNumber(cleanedNumber);

    if (validatePhoneNumber(cleanedNumber)) {
      setPhoneError('');
    } else {
      setPhoneError('Invalid mobile number');
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar
        barStyle="light-content"
        backgroundColor="#071E16"
      />

      <KeyboardAvoidingView
        style={styles.keyboardContainer}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={0}
      >
        {/* HEADER */}
        <View
          style={[
            styles.headerSolid,
            keyboardVisible && styles.headerCompact,
          ]}
        >
          <SafeAreaView>
            <View style={styles.headerContent}>
              <View
                style={[
                  styles.logoWrapper,
                  keyboardVisible && styles.logoWrapperCompact,
                ]}
              >
                <Image
                  source={require('../assets/images/aqualogo.png')}
                  style={[
                    styles.logoImage,
                    keyboardVisible && styles.logoImageCompact,
                  ]}
                  resizeMode="contain"
                />
              </View>

              <Text
                style={[
                  styles.appName,
                  keyboardVisible && styles.appNameCompact,
                ]}
              >
                Aqua Credit
              </Text>

              <Text
                style={[
                  styles.tagline,
                  keyboardVisible && styles.taglineCompact,
                ]}
              >
                Digital Khata for Business
              </Text>

              {!keyboardVisible && (
                <View style={styles.decorativeLine} />
              )}
            </View>
          </SafeAreaView>
        </View>

        {/* MAIN CONTENT */}
        <ScrollView
          ref={scrollViewRef}
          style={styles.scrollView}
          contentContainerStyle={[
            styles.scrollContent,
            keyboardVisible && styles.scrollContentKeyboard,
          ]}
          showsVerticalScrollIndicator={false}
          bounces={false}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode={
            Platform.OS === 'ios' ? 'interactive' : 'on-drag'
          }
          automaticallyAdjustKeyboardInsets={Platform.OS === 'ios'}
        >
          <View style={styles.content}>
            {/* LOGIN CARD */}
            <View
              style={[
                styles.premiumCard,
                keyboardVisible && styles.premiumCardKeyboard,
              ]}
            >
              {/* CARD HEADER */}
              <View
                style={[
                  styles.cardHeader,
                  keyboardVisible && styles.cardHeaderKeyboard,
                ]}
              >
                <View
                  style={[
                    styles.iconContainer,
                    keyboardVisible && styles.iconContainerCompact,
                  ]}
                >
                  <Smartphone
                    size={keyboardVisible ? 20 : 24}
                    color="#0A4D3C"
                  />
                </View>

                <Text style={styles.cardTitle}>
                  Welcome Back
                </Text>

                <Text style={styles.cardSubtitle}>
                  Enter your mobile number to continue
                </Text>
              </View>

              {/* MOBILE INPUT */}
              <View style={styles.inputSection}>
                <Text style={styles.inputLabel}>
                  Mobile Number
                </Text>

                <View
                  style={[
                    styles.phoneInputContainer,
                    isFocused && styles.phoneInputContainerFocused,
                    phoneError &&
                      phoneNumber.length > 0 &&
                      styles.phoneInputContainerError,
                  ]}
                >
                  <View style={styles.countryCode}>
                    <Text style={styles.countryCodeText}>
                      +91
                    </Text>
                  </View>

                  <View style={styles.divider} />

                  <TextInput
                    style={styles.phoneInput}
                    value={phoneNumber}
                    onChangeText={handleChange}
                    placeholder="Mobile Number"
                    placeholderTextColor="rgba(10,77,60,0.3)"
                    keyboardType="number-pad"
                    maxLength={10}
                    onFocus={() => setIsFocused(true)}
                    onBlur={() => setIsFocused(false)}
                    returnKeyType="done"
                    onSubmitEditing={Keyboard.dismiss}
                    autoComplete="tel-national"
                  />
                </View>

                {/* VALIDATION */}
                {phoneNumber.length > 0 && (
                  <View style={styles.validationContainer}>
                    <View
                      style={[
                        styles.validationDot,
                        validatePhoneNumber(phoneNumber)
                          ? styles.validationDotValid
                          : styles.validationDotInvalid,
                      ]}
                    />

                    <Text
                      style={[
                        styles.validationText,
                        validatePhoneNumber(phoneNumber)
                          ? styles.validText
                          : styles.errorText,
                      ]}
                    >
                      {validatePhoneNumber(phoneNumber)
                        ? 'Valid mobile number'
                        : phoneError || 'Invalid mobile number'}
                    </Text>
                  </View>
                )}
              </View>

              {/* CONTINUE BUTTON */}
              <TouchableOpacity
                style={[
                  styles.continueButton,
                  phoneNumber.length === 10
                    ? styles.continueButtonActive
                    : styles.continueButtonInactive,
                ]}
                onPress={handleContinue}
                disabled={phoneNumber.length !== 10}
                activeOpacity={0.8}
              >
                <View style={styles.buttonContent}>
                  <Text style={styles.continueButtonText}>
                    Continue
                  </Text>

                  <ChevronRight
                    size={20}
                    color="#FFFFFF"
                  />
                </View>
              </TouchableOpacity>

              {/* TERMS */}
              <Text style={styles.termsText}>
                By continuing, you agree to our{' '}
                <Text style={styles.linkText}>
                  Terms of Service
                </Text>
                {' '}and{' '}
                <Text style={styles.linkText}>
                  Privacy Policy
                </Text>
              </Text>
            </View>

            {/* SECURITY BADGE */}
            <View style={styles.trustBadge}>
              <Shield size={16} color="#0A4D3C" />

              <Text style={styles.trustText}>
                100% Secure • OTP Verification
              </Text>
            </View>
          </View>
        </ScrollView>

        {/* FOOTER - HIDDEN WHILE KEYBOARD IS OPEN */}
        {!keyboardVisible && (
          <View style={styles.footer}>
            <Text style={styles.footerText}>
              Trusted by 10M+ businesses across India
            </Text>
          </View>
        )}
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },

  keyboardContainer: {
    flex: 1,
  },

  // HEADER
  headerSolid: {
    backgroundColor: '#071E16',
    paddingTop: 30,
    paddingBottom: 28,
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
    shadowColor: '#071E16',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 8,
  },

  headerCompact: {
    paddingTop: 8,
    paddingBottom: 10,
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
  },

  headerContent: {
    alignItems: 'center',
    paddingHorizontal: 24,
  },

  logoWrapper: {
    marginBottom: 10,
    shadowColor: '#10B981',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.4,
    shadowRadius: 20,
    elevation: 10,
  },

  logoWrapperCompact: {
    marginBottom: 2,
  },

  logoImage: {
    width: 110,
    height: 110,
  },

  logoImageCompact: {
    width: 48,
    height: 48,
  },

  appName: {
    fontSize: 30,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: 1,
    marginBottom: 6,
    textShadowColor: 'rgba(0,0,0,0.2)',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 3,
  },

  appNameCompact: {
    fontSize: 19,
    marginBottom: 2,
  },

  tagline: {
    fontSize: 15,
    color: 'rgba(255,255,255,0.7)',
    fontWeight: '500',
    letterSpacing: 0.5,
  },

  taglineCompact: {
    fontSize: 11,
  },

  decorativeLine: {
    width: 60,
    height: 3,
    backgroundColor: '#10B981',
    marginTop: 18,
    borderRadius: 2,
    opacity: 0.8,
  },

  // SCROLL CONTENT
  scrollView: {
    flex: 1,
  },

  scrollContent: {
    flexGrow: 1,
    paddingBottom: 20,
  },

  scrollContentKeyboard: {
    paddingBottom: 30,
  },

  content: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 25,
    paddingBottom: 15,
    justifyContent: 'center',
  },

  // LOGIN CARD
  premiumCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 5,
    borderWidth: 1,
    borderColor: 'rgba(10,77,60,0.1)',
  },

  premiumCardKeyboard: {
    padding: 20,
    borderRadius: 20,
  },

  cardHeader: {
    alignItems: 'center',
    marginBottom: 28,
  },

  cardHeaderKeyboard: {
    marginBottom: 18,
  },

  iconContainer: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: 'rgba(10,77,60,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },

  iconContainerCompact: {
    width: 42,
    height: 42,
    borderRadius: 21,
    marginBottom: 8,
  },

  cardTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#0A4D3C',
    marginBottom: 8,
  },

  cardSubtitle: {
    fontSize: 14,
    color: '#64748B',
    textAlign: 'center',
  },

  // INPUT
  inputSection: {
    marginBottom: 22,
  },

  inputLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#0A4D3C',
    marginBottom: 8,
    marginLeft: 4,
  },

  phoneInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    borderRadius: 16,
    backgroundColor: '#F8FAFC',
    overflow: 'hidden',
    minHeight: 58,
  },

  phoneInputContainerFocused: {
    borderColor: '#0A4D3C',
    backgroundColor: '#FFFFFF',
    shadowColor: '#0A4D3C',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },

  phoneInputContainerError: {
    borderColor: '#EF4444',
    backgroundColor: '#FEF2F2',
  },

  countryCode: {
    paddingHorizontal: 16,
    paddingVertical: 14,
    justifyContent: 'center',
  },

  countryCodeText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#0A4D3C',
  },

  divider: {
    width: 1,
    height: 30,
    backgroundColor: '#E2E8F0',
    marginRight: 12,
  },

  phoneInput: {
    flex: 1,
    paddingVertical: 14,
    paddingRight: 16,
    fontSize: 16,
    color: '#1E293B',
    fontWeight: '500',
  },

  // VALIDATION
  validationContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 10,
    marginLeft: 4,
  },

  validationDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginRight: 8,
  },

  validationDotValid: {
    backgroundColor: '#0A4D3C',
  },

  validationDotInvalid: {
    backgroundColor: '#EF4444',
  },

  validationText: {
    fontSize: 13,
    fontWeight: '500',
  },

  errorText: {
    color: '#EF4444',
  },

  validText: {
    color: '#0A4D3C',
  },

  // CONTINUE BUTTON
  continueButton: {
    borderRadius: 16,
    overflow: 'hidden',
    marginBottom: 18,
    shadowColor: '#0A4D3C',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },

  continueButtonActive: {
    backgroundColor: '#0A4D3C',
  },

  continueButtonInactive: {
    backgroundColor: '#CCCCCC',
  },

  buttonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 17,
    paddingHorizontal: 24,
    minHeight: 56,
  },

  continueButtonText: {
    fontSize: 18,
    fontWeight: '700',
    color: '#FFFFFF',
    marginRight: 8,
  },

  // TERMS
  termsText: {
    fontSize: 12,
    color: '#64748B',
    textAlign: 'center',
    lineHeight: 18,
  },

  linkText: {
    color: '#0A4D3C',
    fontWeight: '600',
    textDecorationLine: 'underline',
  },

  // SECURITY BADGE
  trustBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 18,
    paddingVertical: 12,
    backgroundColor: 'rgba(10,77,60,0.05)',
    borderRadius: 30,
    alignSelf: 'center',
    paddingHorizontal: 20,
  },

  trustText: {
    fontSize: 13,
    color: '#0A4D3C',
    fontWeight: '600',
    marginLeft: 8,
  },

  // FOOTER
  footer: {
    paddingHorizontal: 24,
    paddingBottom: Platform.OS === 'ios' ? 12 : 18,
    paddingTop: 8,
    alignItems: 'center',
  },

  footerText: {
    fontSize: 13,
    color: '#94A3B8',
    textAlign: 'center',
    fontWeight: '500',
  },
});
