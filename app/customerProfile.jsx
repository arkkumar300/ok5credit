
import React, { useState, useEffect, useCallback } from 'react';
import {
  View, Text, TextInput, SafeAreaView, StyleSheet, ScrollView,
  TouchableOpacity, Modal, Alert, ActivityIndicator,
  KeyboardAvoidingView, Platform, StatusBar,
} from 'react-native';

import {
  User, Phone, Mail, MapPin, Delete, ChevronRight,
  ArrowLeft, Camera, Check, X as XIcon, TrendingUp, Wallet,
  Award,
} from 'lucide-react-native';

import { useRouter, useLocalSearchParams } from 'expo-router';
import { Avatar } from 'react-native-paper';
import * as ImagePicker from 'expo-image-picker';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { LinearGradient } from 'expo-linear-gradient';
import ApiService from './components/ApiServices';
import getSignedUrl from './components/signedURL';
import { useFocusEffect } from '@react-navigation/native';

const COLORS = {
  primary: '#0A4D3C',
  primaryLight: '#1B6B50',
  secondary: '#059669',
  background: '#F8F9FA',
  white: '#FFFFFF',
  black: '#1E293B',
  gray: '#64748B',
  lightGray: '#94A3B8',
  lighterGray: '#F1F5F9',
  error: '#DC2626',
  success: '#059669',
  border: '#F1F5F9',
  textPrimary: '#1E293B',
  textSecondary: '#64748B',
  textMuted: '#94A3B8',
};

// Same colors as Dashboard
const getStageColor = (stage) => {
  switch (stage) {
    case 'stage1': return '#F97316';
    case 'stage2': return '#EA580C';
    case 'stage3': return '#DC2626';
    case 'stage4': return '#991B1B';
    default: return '#64748B';
  }
};

const DEFAULT_AVATAR =
  'https://images.pexels.com/photos/3785079/pexels-photo-3785079.jpeg?auto=compress&cs=tinysrgb&w=400&h=400';

const STAGES = [
  { key: 'stage1', label: 'In Time' },
  { key: 'stage2', label: 'Moderate Delay' },
  { key: 'stage3', label: 'More Delay' },
  { key: 'stage4', label: 'Defaulted' },
];

const ProfileScreen = () => {
  const router = useRouter();
  const { ID, profileType } = useLocalSearchParams();

  const [activeModal, setActiveModal] = useState(null);
  const [profile, setProfile] = useState(null);
  const [imageUri, setImageUri] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  // Defaulter summary
  const [defaulterSummary, setDefaulterSummary] = useState(null);
  const [summaryLoading, setSummaryLoading] = useState(false);

  const isCustomer = profileType === 'customer';

  const endpoint = isCustomer
    ? `/customers/${ID}`
    : `/supplier/${ID}`;

  // Customer and supplier defaulter endpoints
  const defaulterEndpoint = isCustomer
    ? `/transactions/defaulters/customer/${ID}`
    : `/transactions/defaulters/supplier/${ID}`;

  // ---------- Fetch Defaulter Summary ----------
  const fetchDefaulterSummary = useCallback(async () => {
    try {
      setSummaryLoading(true);

      const userData = await AsyncStorage.getItem('userData');
      if (!userData) return;

      const parsedUser = JSON.parse(userData);
      const { id: userId, owner_user_id: ownerId } = parsedUser;

      const response = await ApiService.get(defaulterEndpoint, {
        params: { userId, ownerId },
      });

      if (response?.data?.success) {
        const data = response.data.data;
        setDefaulterSummary(data?.defaulter_summary || null);
      } else {
        setDefaulterSummary(null);
      }
    } catch (err) {
      console.error('Defaulter summary error:', err);
      setDefaulterSummary(null);
    } finally {
      setSummaryLoading(false);
    }
  }, [defaulterEndpoint]);

  // ---------- Fetch Profile ----------
  const fetchProfile = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const userData = await AsyncStorage.getItem('userData');
      const parsedUser = userData ? JSON.parse(userData) : null;

      if (!parsedUser?.id) {
        throw new Error('User session not found');
      }

      const { id: userId, owner_user_id: ownerId } = parsedUser;

      const response = await ApiService.post(endpoint, {
        userId,
        ownerId,
      });

      const data = response?.data ?? {};
      const profileData = isCustomer ? data?.customer : data?.supplier;

      setProfile(profileData || null);

      if (profileData?.photo) {
        const signedUrl = await getSignedUrl(profileData.photo);
        setImageUri(signedUrl);
      } else {
        setImageUri(null);
      }

      // Fetch overdue count and stage breakdown
      fetchDefaulterSummary();

    } catch (err) {
      console.error('Fetch error:', err);
      setError('Failed to load profile data');
      Alert.alert('Error', 'Could not load profile. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [endpoint, isCustomer, fetchDefaulterSummary]);

  useEffect(() => {
    if (ID && profileType) {
      fetchProfile();
    }
  }, [ID, profileType, fetchProfile]);

  useFocusEffect(
    useCallback(() => {
      if (profile?.photo) {
        getSignedUrl(profile.photo)
          .then(setImageUri)
          .catch(err => console.error('Photo URL error:', err));
      }
    }, [profile?.photo])
  );

  // ---------- Update Profile ----------
  const updateProfile = async (payload) => {
    try {
      setSaving(true);

      const userData = await AsyncStorage.getItem('userData');
      const parsedUser = JSON.parse(userData);

      const { id: userId, owner_user_id: ownerId } = parsedUser;

      const response = await ApiService.put(endpoint, {
        ...payload,
        userId,
        ownerId,
      });

      const updatedData = response?.data
        ? isCustomer
          ? response.data.customer
          : response.data.supplier
        : null;

      if (updatedData) {
        setProfile(updatedData);

        if (payload.photo) {
          const signedUrl = await getSignedUrl(payload.photo);
          setImageUri(signedUrl);
        }
      }

      return updatedData;
    } catch (err) {
      console.error('Update error:', err);
      Alert.alert('Error', 'Failed to update profile. Please try again.');
      return null;
    } finally {
      setSaving(false);
    }
  };

  // ---------- Image Handling ----------
  const handleImagePick = async (type) => {
    try {
      if (type === 'camera') {
        let permissionResult =
          await ImagePicker.getCameraPermissionsAsync();

        if (permissionResult.status !== 'granted') {
          permissionResult =
            await ImagePicker.requestCameraPermissionsAsync();
        }

        if (permissionResult.status !== 'granted') {
          Alert.alert(
            'Permission Required',
            'Camera permission is required to take a photo.'
          );
          return;
        }
      }

      if (type === 'gallery') {
        const { status } =
          await ImagePicker.requestMediaLibraryPermissionsAsync();

        if (status !== 'granted') {
          Alert.alert(
            'Permission Required',
            'Photo library permission is required to choose an image.'
          );
          return;
        }
      }

      const options = {
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.5,
      };

      const result = type === 'camera'
        ? await ImagePicker.launchCameraAsync(options)
        : await ImagePicker.launchImageLibraryAsync(options);

      if (result.canceled || !result.assets?.[0]?.uri) return;

      const localUri = result.assets[0].uri;
      setImageUri(localUri);

      const fileName = localUri.split('/').pop();
      const fileType = fileName.split('.').pop();

      const formData = new FormData();

      formData.append('file', {
        uri: localUri,
        name: fileName,
        type: `image/${fileType}`,
      });

      const uploadResponse = await ApiService.post('/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      const fileInfo = uploadResponse?.data?.file_info;

      const filePath =
        fileInfo?.url ||
        fileInfo?.path ||
        fileInfo?.key ||
        fileInfo?.filename;

      if (!filePath) {
        throw new Error('Upload did not return a file path');
      }

      const updated = await updateProfile({ photo: filePath });

      if (updated) {
        Alert.alert('Success', 'Profile photo updated successfully!');
      }
    } catch (err) {
      console.error('Image pick error:', err);

      if (
        err.message?.includes('ActivityNotFoundException') ||
        err.message?.includes('No Activity found')
      ) {
        Alert.alert(
          'Camera Not Available',
          'Please use a physical device or install a camera app on the emulator.'
        );
      } else {
        Alert.alert('Error', 'Failed to process image. Please try again.');
      }
    }
  };

  const showImageOptions = () => {
    Alert.alert('Update Profile Photo', 'Choose an option', [
      { text: 'Take Photo', onPress: () => handleImagePick('camera') },
      { text: 'Choose from Gallery', onPress: () => handleImagePick('gallery') },
      { text: 'Cancel', style: 'cancel' },
    ]);
  };

  // ---------- Delete ----------
  const handleDelete = () => {
    Alert.alert(
      'Delete Profile',
      `Are you sure you want to delete this ${profileType}? This action cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            const result = await updateProfile({ status: 'Inactive' });
            if (result) router.back();
          },
        },
      ]
    );
  };

  // ---------- Loading / Error ----------
  if (loading && !profile) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={COLORS.primary} />
        <Text style={styles.loadingText}>Loading profile...</Text>
      </View>
    );
  }

  if (error && !profile) {
    return (
      <View style={styles.errorContainer}>
        <Text style={styles.errorText}>{error}</Text>
        <TouchableOpacity
          style={styles.retryButton}
          onPress={fetchProfile}
        >
          <Text style={styles.retryButtonText}>Retry</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const overdueCount = Number(defaulterSummary?.overdue_count || 0);
  const totalAmount = Math.abs(Number(profile?.total_amount || 0));

  return (
    <View style={styles.container}>
      <StatusBar
        barStyle="light-content"
        backgroundColor={COLORS.primary}
      />

      <LinearGradient
        colors={[COLORS.primary, COLORS.primaryLight]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.headerGradient}
      >
        <SafeAreaView>
          <View style={styles.header}>
            <TouchableOpacity
              style={styles.backButton}
              onPress={() => router.back()}
              activeOpacity={0.7}
            >
              <ArrowLeft size={20} color={COLORS.white} />
            </TouchableOpacity>

            <View style={styles.headerTitleContainer}>
              <Text style={styles.headerTitle} numberOfLines={1}>
                {profile?.name || 'Profile'}
              </Text>
              <Text style={styles.headerSubtitle}>
                {isCustomer ? 'Customer Details' : 'Supplier Details'}
              </Text>
            </View>

            <View style={styles.headerRight} />
          </View>
        </SafeAreaView>
      </LinearGradient>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        
        
      >
        {/* Profile Photo */}
        <View style={styles.photoCard}>
          <View style={styles.avatarContainer}>
            <Avatar.Image
              source={{ uri: imageUri || DEFAULT_AVATAR }}
              size={100}
              style={styles.avatar}
            />

            <TouchableOpacity
              style={styles.cameraButton}
              onPress={showImageOptions}
            >
              <Camera size={16} color={COLORS.white} />
            </TouchableOpacity>
          </View>

          <Text style={styles.profileName}>
            {profile?.name || 'No Name'}
          </Text>

          <View style={styles.profileTypeBadge}>
            <Text style={styles.profileTypeText}>
              {isCustomer ? 'Customer' : 'Supplier'}
            </Text>
          </View>
        </View>

        {/* Stats: Overdue Count and Total Amount */}
       {/* Overdue Count */}
<View style={styles.statsContainer}>
  <View style={styles.overdueCard}>
    <View style={styles.overdueIcon}>
      <Wallet size={22} color="#DC2626" />
    </View>

    {summaryLoading ? (
      <ActivityIndicator size="small" color={COLORS.primary} />
    ) : (
      <Text style={styles.statNumber}>
        {overdueCount}
      </Text>
    )}

    <Text style={styles.statLabel}>Overdue Count</Text>
  </View>
</View>

        {/* Stage Breakdown */}
        <View style={styles.stageCard}>
          <View style={styles.stageHeader}>
            <Award size={20} color={COLORS.primary} />
            <Text style={styles.stageTitle}>Stage Breakdown</Text>
          </View>

          {summaryLoading ? (
            <View style={styles.stageLoading}>
              <ActivityIndicator
                size="small"
                color={COLORS.primary}
              />
              <Text style={styles.stageLoadingText}>
                Loading stage breakdown...
              </Text>
            </View>
          ) : (
            STAGES.map((stage) => {
              const color = getStageColor(stage.key);

              const count = Number(
                defaulterSummary?.stage_breakdown?.[
                  `${stage.key}_count`
                ] || 0
              );

              return (
                <View key={stage.key} style={styles.stageItem}>
                  <View style={styles.stageInfo}>
                    <View
                      style={[
                        styles.stageDot,
                        { backgroundColor: color },
                      ]}
                    />
                    <Text style={styles.stageName}>
                      {stage.label}
                    </Text>
                  </View>

                  <View
                    style={[
                      styles.stageBar,
                      { backgroundColor: `${color}20` },
                    ]}
                  >
                    <View
                      style={[
                        styles.stageBarFill,
                        {
                          width: `${Math.min(count * 25, 100)}%`,
                          backgroundColor: color,
                        },
                      ]}
                    />
                  </View>

                  <Text
                    style={[
                      styles.stageCount,
                      { color },
                    ]}
                  >
                    {count}
                  </Text>
                </View>
              );
            })
          )}
        </View>

        {/* Profile Information */}
        <View style={styles.infoCard}>
          <ProfileItem
            icon={User}
            label="Full Name"
            value={profile?.name || 'Not provided'}
            onPress={() => setActiveModal('name')}
          />

          <ProfileItem
            icon={User}
            label="Nick Name"
            value={profile?.nickName || profile?.nick_name || 'Not provided'}
            onPress={() => setActiveModal('nickName')}
          />

          <ProfileItem
            icon={Phone}
            label="Phone Number"
            value={profile?.mobile || 'Not provided'}
            onPress={() => setActiveModal('mobile')}
          />

          <ProfileItem
            icon={MapPin}
            label="Address"
            value={profile?.address || 'Not provided'}
            onPress={() => setActiveModal('address')}
            multiline
          />

          <ProfileItem
            icon={Mail}
            label="Email Address"
            value={profile?.email || 'Not provided'}
            onPress={() => setActiveModal('email')}
          />

          <TouchableOpacity
            style={[styles.item, styles.deleteItem]}
            onPress={handleDelete}
          >
            <View
              style={[
                styles.iconContainer,
                { backgroundColor: 'rgba(220,38,38,0.1)' },
              ]}
            >
              <Delete size={20} color={COLORS.error} />
            </View>

            <View style={styles.textContainer}>
              <Text style={[styles.label, { color: COLORS.error }]}>
                Delete Profile
              </Text>
              <Text style={styles.subtitle}>
                Remove this {profileType} permanently
              </Text>
            </View>

            <ChevronRight size={16} color={COLORS.gray} />
          </TouchableOpacity>
        </View>
      </ScrollView>

      {/* Edit Modals */}
      <EditModal
        visible={activeModal === 'name'}
        onClose={() => setActiveModal(null)}
        title="Edit Full Name"
        value={profile?.name}
        field="name"
        onSave={updateProfile}
        placeholder="Enter full name"
        saving={saving}
      />

      <EditModal
        visible={activeModal === 'nickName'}
        onClose={() => setActiveModal(null)}
        title="Edit Nick Name"
        value={profile?.nickName || profile?.nick_name}
        field="nickName"
        onSave={updateProfile}
        placeholder="Enter nick name"
        saving={saving}
      />

      <EditModal
        visible={activeModal === 'mobile'}
        onClose={() => setActiveModal(null)}
        title="Edit Phone Number"
        value={profile?.mobile}
        field="mobile"
        onSave={updateProfile}
        placeholder="Enter phone number"
        keyboardType="phone-pad"
        saving={saving}
      />

      <EditModal
        visible={activeModal === 'address'}
        onClose={() => setActiveModal(null)}
        title="Edit Address"
        value={profile?.address}
        field="address"
        onSave={updateProfile}
        placeholder="Enter complete address"
        multiline
        numberOfLines={3}
        saving={saving}
      />

      <EditModal
        visible={activeModal === 'email'}
        onClose={() => setActiveModal(null)}
        title="Edit Email Address"
        value={profile?.email}
        field="email"
        onSave={updateProfile}
        placeholder="Enter email address"
        keyboardType="email-address"
        saving={saving}
      />
    </View>
  );
};

// ---------- Profile Item ----------
const ProfileItem = ({
  icon: Icon,
  label,
  value,
  onPress,
  multiline,
}) => (
  <TouchableOpacity
    style={styles.item}
    onPress={onPress}
    activeOpacity={0.7}
    disabled={!onPress}
  >
    <View style={styles.iconContainer}>
      <Icon size={18} color={COLORS.primary} />
    </View>

    <View style={styles.textContainer}>
      <Text style={styles.label}>{label}</Text>
      <Text
        style={[
          styles.value,
          multiline && styles.multilineValue,
        ]}
        numberOfLines={multiline ? 3 : 1}
      >
        {value}
      </Text>
    </View>

    {onPress && (
      <ChevronRight size={16} color={COLORS.gray} />
    )}
  </TouchableOpacity>
);

// ---------- Edit Modal ----------
const EditModal = ({
  visible,
  onClose,
  title,
  value,
  field,
  onSave,
  placeholder,
  keyboardType = 'default',
  multiline = false,
  numberOfLines = 1,
  saving = false,
}) => {
  const [inputValue, setInputValue] = useState(value || '');

  useEffect(() => {
    if (visible) {
      setInputValue(value || '');
    }
  }, [value, visible]);

  const handleSave = async () => {
    const trimmed = inputValue.trim();

    if (!trimmed) {
      Alert.alert('Error', 'Please enter a value');
      return;
    }

    const result = await onSave({ [field]: trimmed });

    if (result) {
      Alert.alert('Success', 'Profile updated successfully!');
      onClose();
    }
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.modalContainer}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={onClose}
        />

        <View style={styles.modalContent}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>{title}</Text>

            <TouchableOpacity
              onPress={onClose}
              style={styles.modalCloseButton}
            >
              <XIcon size={20} color={COLORS.gray} />
            </TouchableOpacity>
          </View>

          <TextInput
            style={[
              styles.modalInput,
              multiline && styles.modalTextArea,
            ]}
            value={inputValue}
            onChangeText={setInputValue}
            placeholder={placeholder}
            placeholderTextColor={COLORS.textMuted}
            keyboardType={keyboardType}
            multiline={multiline}
            numberOfLines={numberOfLines}
            autoFocus
            editable={!saving}
          />

          <View style={styles.modalActions}>
            <TouchableOpacity
              style={[styles.modalButton, styles.cancelButton]}
              onPress={onClose}
              disabled={saving}
            >
              <Text style={styles.cancelButtonText}>Cancel</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.modalButton, styles.saveButton]}
              onPress={handleSave}
              disabled={saving}
            >
              {saving ? (
                <ActivityIndicator
                  size="small"
                  color={COLORS.white}
                />
              ) : (
                <>
                  <Check size={16} color={COLORS.white} />
                  <Text style={styles.saveButtonText}>Save</Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

// ---------- Styles ----------
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },

  headerGradient: {
    paddingTop: Platform.OS === 'android'
      ? StatusBar.currentHeight
      : 0,
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 5,
  },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 16,
  },

  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },

  headerTitleContainer: {
    alignItems: 'center',
    flex: 1,
  },

  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.white,
    letterSpacing: 0.5,
  },

  headerSubtitle: {
    fontSize: 11,
    color: 'rgba(255,255,255,0.8)',
    marginTop: 2,
  },

  headerRight: {
    width: 40,
  },

  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: COLORS.background,
  },

  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: COLORS.textSecondary,
  },

  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },

  errorText: {
    fontSize: 15,
    color: COLORS.error,
    textAlign: 'center',
    marginBottom: 16,
  },

  retryButton: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 25,
  },

  retryButtonText: {
    color: COLORS.white,
    fontSize: 15,
    fontWeight: '600',
  },

  scrollContent: {
    padding: 16,
    paddingBottom: 60,
  },

  photoCard: {
    backgroundColor: COLORS.white,
    borderRadius: 24,
    padding: 24,
    alignItems: 'center',
    marginBottom: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },

  avatarContainer: {
    position: 'relative',
    marginBottom: 16,
  },

  avatar: {
    backgroundColor: COLORS.lighterGray,
    borderWidth: 3,
    borderColor: COLORS.white,
  },

  cameraButton: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    backgroundColor: COLORS.primary,
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: COLORS.white,
    elevation: 3,
  },

  profileName: {
    fontSize: 22,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: 8,
  },

  profileTypeBadge: {
    backgroundColor: 'rgba(10,77,60,0.1)',
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 20,
  },

  profileTypeText: {
    fontSize: 13,
    color: COLORS.primary,
    fontWeight: '600',
  },

  statsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
    marginBottom: 16,
  },

  statCard: {
    flex: 1,
    backgroundColor: COLORS.white,
    borderRadius: 20,
    padding: 16,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 135,
    borderWidth: 1,
    borderColor: COLORS.border,
    elevation: 2,
  },

  statIconContainer: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 10,
  },

  statNumber: {
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: 4,
  },

  statLabel: {
    fontSize: 11,
    color: COLORS.textSecondary,
    fontWeight: '500',
  },

  // Stage Breakdown
  stageCard: {
    backgroundColor: COLORS.white,
    borderRadius: 20,
    padding: 18,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    elevation: 2,
  },

  stageHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 18,
  },

  stageTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.primary,
  },

  stageLoading: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 18,
    gap: 10,
  },

  stageLoadingText: {
    color: COLORS.textSecondary,
    fontSize: 13,
  },

  stageItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 14,
  },

  stageInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    width: 125,
    gap: 6,
  },

  stageDot: {
    width: 9,
    height: 9,
    borderRadius: 5,
  },

  stageName: {
    fontSize: 12,
    color: COLORS.textPrimary,
    fontWeight: '500',
  },

  stageBar: {
    flex: 1,
    height: 9,
    borderRadius: 5,
    marginHorizontal: 8,
    overflow: 'hidden',
  },

  stageBarFill: {
    height: '100%',
    borderRadius: 5,
  },

  stageCount: {
    width: 30,
    fontSize: 13,
    fontWeight: '700',
    textAlign: 'right',
  },

  // Profile information
  infoCard: {
    backgroundColor: COLORS.white,
    borderRadius: 20,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: COLORS.border,
    elevation: 2,
  },

  item: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },

  deleteItem: {
    borderBottomWidth: 0,
  },

  iconContainer: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: 'rgba(10,77,60,0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },

  textContainer: {
    flex: 1,
  },

  label: {
    fontSize: 11,
    color: COLORS.textSecondary,
    marginBottom: 4,
    fontWeight: '500',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },

  value: {
    fontSize: 15,
    color: COLORS.textPrimary,
    fontWeight: '600',
  },

  multilineValue: {
    lineHeight: 20,
  },

  subtitle: {
    fontSize: 11,
    color: COLORS.textMuted,
    marginTop: 2,
  },

  // Edit modal
  modalContainer: {
    flex: 1,
    justifyContent: 'flex-end',
  },

  modalOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },

  modalContent: {
    backgroundColor: COLORS.white,
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    padding: 24,
    minHeight: 280,
  },

  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
  },

  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.primary,
  },

  modalCloseButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: COLORS.background,
    alignItems: 'center',
    justifyContent: 'center',
  },

  modalInput: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 16,
    padding: 16,
    fontSize: 15,
    color: COLORS.textPrimary,
    marginBottom: 24,
    minHeight: 56,
    backgroundColor: COLORS.background,
  },

  modalTextArea: {
    minHeight: 100,
    textAlignVertical: 'top',
  },

  modalActions: {
    flexDirection: 'row',
    gap: 12,
  },

  modalButton: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 14,
    borderRadius: 25,
    gap: 6,
  },

  cancelButton: {
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
  },

  saveButton: {
    backgroundColor: COLORS.primary,
  },

  cancelButtonText: {
    color: COLORS.textSecondary,
    fontSize: 15,
    fontWeight: '600',
  },

  saveButtonText: {
    color: COLORS.white,
    fontSize: 15,
    fontWeight: '600',
  },

  statsContainer: {
  marginBottom: 16,
},

overdueCard: {
  backgroundColor: COLORS.white,
  borderRadius: 20,
  padding: 18,
  alignItems: 'center',
  justifyContent: 'center',
  borderWidth: 1,
  borderColor: COLORS.border,
  elevation: 2,
},

overdueIcon: {
  width: 46,
  height: 46,
  borderRadius: 23,
  backgroundColor: 'rgba(220,38,38,0.1)',
  justifyContent: 'center',
  alignItems: 'center',
  marginBottom: 10,
},
});

export default ProfileScreen;
